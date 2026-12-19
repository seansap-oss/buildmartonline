package in.manipur.buildmart;

import android.app.*;
import android.os.*;
import android.view.*;
import android.widget.*;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import java.net.*;
import java.io.*;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private String origin;
    private static final String CONFIG = "https://raw.githubusercontent.com/seansap-oss/buildmartonline/main/store.json";
    private static final String TEST_ORIGIN = "";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, () -> back());
        connect();
    }

    private void display(View content) {
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff1b365d);
        frame.addView(content, new FrameLayout.LayoutParams(-1,-1));
        frame.setOnApplyWindowInsetsListener((v, ins) -> {
            v.setPadding(ins.getSystemWindowInsetLeft(), ins.getSystemWindowInsetTop(),
                         ins.getSystemWindowInsetRight(), ins.getSystemWindowInsetBottom());
            return ins.consumeSystemWindowInsets();
        });
        setContentView(frame);
        frame.requestApplyInsets();
    }

    private void message(String info, boolean retry) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(0xff1b365d);
        box.setPadding(64,80,64,80);
        TextView title = new TextView(this);
        title.setText("Manipur Buildmart");
        title.setTextSize(27);
        title.setTextColor(0xffffffff);
        box.addView(title);
        TextView text = new TextView(this);
        text.setGravity(Gravity.CENTER);
        text.setTextSize(16);
        text.setTextColor(0xfff1f4ff);
        text.setPadding(0,48,0,48);
        text.setText(info);
        box.addView(text);
        if (retry) {
            Button button = new Button(this);
            button.setText("Try again");
            button.setOnClickListener(v -> connect());
            box.addView(button);
        }
        display(box);
    }

    private void connect() {
        message("Connecting to the store…",false);
        new Thread(() -> {
            try {
                if(!TEST_ORIGIN.isEmpty()) { runOnUiThread(() -> open(TEST_ORIGIN)); return; }
                HttpURLConnection conn = (HttpURLConnection)new URL(CONFIG).openConnection();
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(10000);
                conn.setInstanceFollowRedirects(false);
                StringBuilder body = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(),"UTF-8"))) {
                    String line;
                    while ((line=reader.readLine())!=null) body.append(line);
                } finally { conn.disconnect(); }
                String base = new JSONObject(body.toString()).getString("origin");
                if (base.isEmpty()) {
                    runOnUiThread(() -> message("Store sign-in has not been connected yet. Please contact the showroom.",true));
                    return;
                }
                URI uri = new URI(base);
                if (!"https".equals(uri.getScheme()) || uri.getHost()==null || !base.equals("https://"+uri.getHost())) throw new IOException();
                runOnUiThread(() -> open(base));
            } catch (Exception ex) {
                runOnUiThread(() -> message("Unable to connect. Check your internet connection and try again.",true));
            }
        }).start();
    }

    private void open(String base) {
        origin = base;
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUserAgentString(settings.getUserAgentString()+" BuildmartAndroid/1");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri url = req.getUrl();
                if ((url.getScheme()+"://"+url.getEncodedAuthority()).equals(origin) && !url.getPath().startsWith("/admin")) return false;
                if(req.isForMainFrame() && req.hasGesture() && ("https".equals(url.getScheme()) || "tel".equals(url.getScheme()) || "mailto".equals(url.getScheme()))) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,url)); } catch(Exception ignored){}
                }
                return true;
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError err){
                if(r.isForMainFrame()) {web=null;message("The store is unavailable. Please reconnect and try again.",true);}
            }
        });
        display(web);
        web.loadUrl(origin+"/app");
    }

    private void exitPrompt() {
        new AlertDialog.Builder(this).setTitle("Leave Manipur Buildmart?")
            .setMessage("Your selection will be saved on this device.")
            .setNegativeButton("Stay",null).setPositiveButton("Exit",(d,w)->finish()).show();
    }
    private void back() {
        if (web==null) {exitPrompt(); return;}
        web.evaluateJavascript("window.buildmartBack ? window.buildmartBack() : false",result->{
            if (!"true".equals(result)) exitPrompt();
        });
    }
    @Override public void onBackPressed(){back();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.evaluateJavascript("window.checkAccess?.()",null);}
    @Override protected void onDestroy(){if(web!=null)web.destroy();super.onDestroy();}
}
