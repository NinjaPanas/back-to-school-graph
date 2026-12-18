package com.backtoschool.graph;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** The shell: shows the program page and gives it access to files through the system's own dialogs. */
public class MainActivity extends Activity {
    private static final int SAVE = 1, OPEN = 2, LIMIT = 5_000_000;
    private WebView web;
    private boolean ready, restoring;
    private byte[] toSave;
    private ValueCallback<Uri[]> chosen;
    private Intent waiting;   // the file we were opened with, while the page is still loading

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        restoring = state != null;
        if (state == null) waiting = getIntent();
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.page));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setTextZoom(100);   // a larger system font would push the buttons apart
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // links (author, licence) open in the phone's browser, and our page stays
                String scheme = request.getUrl().getScheme();
                if ("https".equals(scheme) || "http".equals(scheme)) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl())); } catch (Exception ignored) { }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (chosen != null) chosen.onReceiveValue(null);
                chosen = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                return start(intent, OPEN);
            }
        });
        FrameLayout frame = new FrameLayout(this);
        frame.addView(web);
        if (Build.VERSION.SDK_INT >= 28) {
            // Without the status bar Android would leave a black strip beside the camera. We take that place
            // ourselves (it gets the page colour) and keep the page clear of the camera.
            WindowManager.LayoutParams window = getWindow().getAttributes();
            window.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(window);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                DisplayCutout camera = insets.getDisplayCutout();   // only what the system has not already left free
                if (camera == null) view.setPadding(0, 0, 0, 0);
                else view.setPadding(camera.getSafeInsetLeft(), camera.getSafeInsetTop(), camera.getSafeInsetRight(), camera.getSafeInsetBottom());
                return insets;
            });
        }
        setContentView(frame);
        hideBars();
        web.loadUrl("file:///android_asset/index.html");
    }

    /** Full screen: the status bar and the navigation buttons come out for a moment with a swipe from the edge. */
    @SuppressWarnings("deprecation")
    private void hideBars() {
        View decor = getWindow().getDecorView();
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = decor.getWindowInsetsController();
            if (bars == null) return;
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsets.Type.systemBars());
        } else {
            decor.setSystemUiVisibility(decor.getSystemUiVisibility() | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }

    // the file dialog or another app may have brought the bars back
    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) hideBars();
    }

    private boolean start(Intent intent, int code) {
        try {
            startActivityForResult(intent, code);
            return true;
        } catch (android.content.ActivityNotFoundException e) {
            onActivityResult(code, RESULT_CANCELED, null);
            return true;
        }
    }

    private void js(String code) { web.evaluateJavascript(code, null); }

    /** What the page can call. Arrives from another thread. */
    private class Bridge {
        @JavascriptInterface
        public boolean restoring() { return restoring; }

        @JavascriptInterface
        public void ready() {
            runOnUiThread(() -> {
                ready = true;
                openWaiting();
            });
        }

        @JavascriptInterface
        public void save(String name, String type, String base64) {
            byte[] content = Base64.decode(base64, Base64.DEFAULT);
            runOnUiThread(() -> {
                if (toSave != null) { js("androidSaved && androidSaved(false)"); return; }   // a second tap while the first dialog is still open
                toSave = content;
                keep(content);
                start(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(type).putExtra(Intent.EXTRA_TITLE, name), SAVE);
            });
        }
    }

    // While the «where to save» dialog is open, the system may unload the app from memory:
    // what we are writing is also kept in the app's own file
    private File pending() { return new File(getCacheDir(), "pending-save"); }
    private void keep(byte[] content) {
        try (OutputStream out = new FileOutputStream(pending())) { out.write(content); } catch (IOException e) { /* it will stay in memory */ }
    }
    private byte[] kept() {
        try (InputStream in = new FileInputStream(pending())) { return readAll(in, Integer.MAX_VALUE); } catch (IOException e) { return null; }
    }
    private static byte[] readAll(InputStream in, int limit) throws IOException {
        ByteArrayOutputStream all = new ByteArrayOutputStream();
        byte[] part = new byte[65536];
        for (int n; (n = in.read(part)) > 0 && all.size() < limit; ) all.write(part, 0, n);
        return all.toByteArray();
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == OPEN && chosen != null) {
            chosen.onReceiveValue(uri == null ? null : new Uri[] {uri});
            chosen = null;
        } else if (code == SAVE) {
            boolean saved = false;
            if (toSave == null) toSave = kept();   // the app was unloaded meanwhile — take it from the file
            if (uri != null && toSave != null) {
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    out.write(toSave);
                    saved = true;
                } catch (IOException | RuntimeException e) {
                    saved = false;   // the page will say «Not saved»
                }
            }
            toSave = null;
            pending().delete();
            js("androidSaved && androidSaved(" + saved + ")");
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        waiting = intent;
        openWaiting();
    }

    private void openWaiting() {
        Intent intent = waiting;
        if (!ready || intent == null) return;
        waiting = null;
        Uri uri = Intent.ACTION_VIEW.equals(intent.getAction()) ? intent.getData()
                : Intent.ACTION_SEND.equals(intent.getAction()) ? (Uri) intent.getParcelableExtra(Intent.EXTRA_STREAM) : null;
        if (uri == null || !"content".equals(uri.getScheme())) return;
        // read off the main thread: with slow storage the window would freeze otherwise
        new Thread(() -> {
            String code;
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                String content = new String(readAll(in, LIMIT), StandardCharsets.UTF_8);
                String name = name(uri);
                code = "openFile(new File([" + JSONObject.quote(content) + "], "
                        + (name == null ? "t('defaultName') + '.b2s'" : JSONObject.quote(name)) + "))";
            } catch (IOException | RuntimeException e) {
                code = "fileMessage(t('unreadable'))";
            }
            String run = code;
            runOnUiThread(() -> js(run));
        }).start();
    }

    private String name(Uri uri) {
        try (Cursor c = getContentResolver().query(uri, new String[] {OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (RuntimeException e) {
            // no name — no problem
        }
        return null;   // the page will fill in the name — in the program's language
    }

    @Override
    public void onBackPressed() {
        if (!ready) { super.onBackPressed(); return; }
        web.evaluateJavascript("androidBack()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);   // minimise: the formulas stay
        });
    }
}
