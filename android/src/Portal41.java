package app.weber.ydx.preview;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.*;

// Each service has its own private process and WebView profile. In particular,
// clearing a portal can never erase the question bank's IndexedDB.
public abstract class Portal41 extends Activity {
    public static final class School extends Portal41 {}
    public static final class Study extends Portal41 {}
    private static boolean initialized;
    static void prepare(boolean school){
        if(!initialized){WebView.setDataDirectorySuffix(school?"ydxschool41":"ydxstudy41");initialized=true;}
    }
    private boolean school,loading,reading,failed;
    private WebView portal;
    private TextView status;
    private String dest,script;
    private boolean trusted(Uri uri){
        if(uri==null||!"https".equals(uri.getScheme())||uri.getUserInfo()!=null||
           (uri.getPort()!=-1&&uri.getPort()!=443)||uri.getHost()==null)return false;
        String suffix=school?"haust.edu.cn":"chaoxing.com";
        return uri.getHost().equals(suffix)||uri.getHost().endsWith("."+suffix)||
            (!school&&(uri.getHost().equals("haust.edu.cn")||uri.getHost().endsWith(".haust.edu.cn")));
    }
    private void action(LinearLayout bar,String label,Runnable op){
        Button item=new Button(this,null,android.R.attr.borderlessButtonStyle);
        item.setText(label);item.setTextSize(14);item.setTextColor(0xff145e57);
        item.setPadding(0,0,0,0);item.setMinimumWidth(0);
        item.setOnClickListener(v->op.run());
        bar.addView(item,new LinearLayout.LayoutParams(0,-2,label.length()>3?1.45f:1));
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        school=this instanceof School;
        prepare(school);
        String key=getIntent().getStringExtra("kind");
        try(InputStream src=getAssets().open("Campus41.json");ByteArrayOutputStream bytes=new ByteArrayOutputStream()){
            byte[] buf=new byte[8192];
            for(int n;(n=src.read(buf))!=-1;)bytes.write(buf,0,n);
            JSONObject config=new JSONObject(new String(bytes.toByteArray(),StandardCharsets.UTF_8));
            JSONArray row=config.getJSONObject("routes").getJSONArray(key);
            if(!row.getString(0).equals(school?"教务":"学习通"))throw new IOException();
            dest=row.getString(2);
            if(!trusted(Uri.parse(dest)))throw new IOException();
            script="("+config.getString("reader")+"\n)("+JSONObject.quote(key)+")";
        }catch(Exception ex){finish();return;}
        portal=new WebView(this);
        if(getIntent().getBooleanExtra("clear",false)){
            portal.clearCache(true);portal.clearHistory();portal.clearFormData();
            WebStorage.getInstance().deleteAllData();
            CookieManager cookies=CookieManager.getInstance();
            cookies.removeAllCookies(ignored->{cookies.flush();finish();});
            return;
        }
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);
        root.setFitsSystemWindows(true);root.setBackgroundColor(0xfff7faf9);
        LinearLayout bar=new LinearLayout(this);
        action(bar,"关闭",this::finish);action(bar,"后退",()->{if(portal.canGoBack())portal.goBack();});
        action(bar,"登录",()->portal.loadUrl(school?"https://jwgl-haust-edu-cn-s.haust.edu.cn/eams/homeExt.action":
            "https://passport2.chaoxing.com/login?fid=&newversion=true&refer=https%3A%2F%2Fi.chaoxing.com"));
        action(bar,"查询页",()->portal.loadUrl(dest));action(bar,"读取本页",this::read);
        status=new TextView(this);status.setTextSize(12);status.setGravity(Gravity.CENTER);
        status.setTextColor(0xff445e60);status.setPadding(6,0,6,12);
        root.addView(bar,new LinearLayout.LayoutParams(-1,-2));root.addView(status,new LinearLayout.LayoutParams(-1,-2));
        root.addView(portal,new LinearLayout.LayoutParams(-1,0,1));setContentView(root);
        WebSettings prefs=portal.getSettings();
        prefs.setJavaScriptEnabled(true);prefs.setDomStorageEnabled(true);
        prefs.setAllowFileAccess(false);prefs.setAllowContentAccess(false);
        prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        prefs.setJavaScriptCanOpenWindowsAutomatically(false);
        portal.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        portal.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
                if(!req.isForMainFrame()&&"about:blank".equals(req.getUrl().toString()))return false;
                if(trusted(req.getUrl()))return false;
                if(req.isForMainFrame())status.setText("链接不属于当前官方站点，已停止跳转");
                return true;
            }
            @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon){
                failed=false;loading=true;status.setText("正在打开 "+Uri.parse(url).getHost());
            }
            @Override public void onPageFinished(WebView v,String url){
                loading=false;
                if(!failed&&url!=null&&trusted(Uri.parse(url)))status.setText(Uri.parse(url).getHost()+" · 登录后可点「查询页」");
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){
                if(r.isForMainFrame()){
                    failed=true;loading=false;
                    status.setText("未能连接，请检查网络后点「查询页」重试");
                }
            }
        });
        portal.loadUrl(dest);
    }
    private void read(){
        if(failed){status.setText("请检查网络后点「查询页」重试");return;}
        if(reading||loading||portal.getUrl()==null||!trusted(Uri.parse(portal.getUrl()))){status.setText("请等待官方页面加载完成");return;}
        reading=true;status.setText("正在读取当前列表…");
        portal.evaluateJavascript(script,encoded->{
            reading=false;if(isFinishing()||isDestroyed())return;
            try{
                String value=(String)new JSONTokener(encoded).nextValue();
                if(value.length()>180000)throw new JSONException("limit");
                JSONObject result=new JSONObject(value);
                if("login".equals(result.optString("error"))){status.setText("请登录后点「查询页」");return;}
                if(result.getJSONArray("records").length()<1)throw new JSONException("empty");
                setResult(RESULT_OK,new Intent().putExtra("records",value));finish();
            }catch(Exception e){status.setText("请打开对应的查询结果再读，或复制表格后粘贴");}
        });
    }
    @Override protected void onDestroy(){
        if(portal!=null){
            portal.stopLoading();ViewParent p=portal.getParent();if(p instanceof ViewGroup)((ViewGroup)p).removeView(portal);
            portal.destroy();portal=null;
        }
        super.onDestroy();
    }
}
