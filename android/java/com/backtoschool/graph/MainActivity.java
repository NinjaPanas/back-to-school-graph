package com.backtoschool.graph;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** Оболонка: показує сторінку програми й дає їй доступ до файлів через вікна самої системи. */
public class MainActivity extends Activity {
    private static final int SAVE = 1, OPEN = 2, LIMIT = 5_000_000;
    private WebView web;
    private boolean ready, restoring;
    private byte[] toSave;
    private ValueCallback<Uri[]> chosen;
    private Intent waiting;   // файл, з яким нас відкрили, поки сторінка ще вантажиться

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        restoring = state != null;
        if (state == null) waiting = getIntent();
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.page));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setTextZoom(100);   // збільшений шрифт системи розсунув би кнопки
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // посилання (автор, ліцензія) — у браузері телефону, а наша сторінка лишається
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
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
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

    /** Те, що може викликати сторінка. Приходить з іншого потоку. */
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
                if (toSave != null) { js("androidSaved && androidSaved(false)"); return; }   // друге натискання, поки відкрито перше вікно
                toSave = content;
                keep(content);
                start(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(type).putExtra(Intent.EXTRA_TITLE, name), SAVE);
            });
        }
    }

    // Поки відкрито вікно «куди зберегти», система може вивантажити застосунок з пам'яті:
    // те, що записуємо, лежить ще й у файлі застосунку
    private File pending() { return new File(getCacheDir(), "pending-save"); }
    private void keep(byte[] content) {
        try (OutputStream out = new FileOutputStream(pending())) { out.write(content); } catch (IOException e) { /* лишиться в пам'яті */ }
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
            if (toSave == null) toSave = kept();   // застосунок встигли вивантажити — беремо з файла
            if (uri != null && toSave != null) {
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    out.write(toSave);
                    saved = true;
                } catch (IOException | RuntimeException e) {
                    saved = false;   // сторінка напише «Не збережено»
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
        // читаємо не в головному потоці: з повільного сховища вікно інакше зависло б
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
            // назви немає — не біда
        }
        return null;   // назву підставить сторінка — мовою програми
    }

    @Override
    public void onBackPressed() {
        if (!ready) { super.onBackPressed(); return; }
        web.evaluateJavascript("androidBack()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);   // згортаємо: формули лишаються
        });
    }
}
