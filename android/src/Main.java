package app.weber.ydx.preview;

import android.speech.tts.TextToSpeech;
import android.security.keystore.*;
import android.util.Base64;
import android.print.*;
import javax.crypto.Cipher;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public final class Main extends Activity {
    // Serve the packaged page under a stable, private WebView origin. No
    // request for this host is ever forwarded to the network.
    private static final String APP = "https://appassets.androidplatform.net/assets/index.html";
    private static final String LEGACY = "file:///android_asset/index.html";
    private volatile String HOME = APP;
    private StudyCopy47 copy47;
    private static final int OPEN = 42, SAVE = 43, ARCHIVE = 44;
    private volatile boolean localPage, localLoading;
    private java.io.File transferFile;
    private java.io.FileOutputStream transferOut;
    private volatile boolean sending;
    private String transferName;
    private synchronized void resetTransfer() {
        try { if (transferOut!=null) transferOut.close(); }catch(Exception ignored){}
        if (transferFile!=null) transferFile.delete();
        transferFile=null;transferOut=null;transferName=null;sending=false;
    }
    private void askForTarget(){
        if(!home()||!sending||transferFile==null||pending!=null||export!=null){resetTransfer();return;}
        String mime=android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(
            transferName.substring(transferName.lastIndexOf('.')+1).toLowerCase(java.util.Locale.ROOT));
        Intent dest=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(mime==null?"application/octet-stream":mime).putExtra(Intent.EXTRA_TITLE,transferName);
        try{startActivityForResult(dest,ARCHIVE);}
        catch(ActivityNotFoundException|SecurityException e){resetTransfer();toast("无法打开文件保存器");}
    }
    private synchronized void finishTransfer(Uri dest){
        if(!sending||transferFile==null||dest==null||!"content".equals(dest.getScheme())){resetTransfer();return;}
        final java.io.File src=transferFile;
        transferFile=null;transferName=null;sending=false;
        new Thread(()->{
            try{
                try(java.io.FileInputStream in=new java.io.FileInputStream(src);
                    OutputStream out=getContentResolver().openOutputStream(dest,"wt")){
                    if(out==null)throw new java.io.IOException();
                    byte[] buf=new byte[131072];int n;
                    while((n=in.read(buf))!=-1)out.write(buf,0,n);
                    out.flush();
                }
                runOnUiThread(()->toast("文件已保存"));
            }catch(Exception e){runOnUiThread(()->toast("文件写入不完整，请重新导出"));}
            finally{src.delete();}
        },"ydx-export").start();
    }
    private WebView web;
    private ValueCallback<Uri[]> pending;
    private String export;
    private void shortcut(Intent intent) {
        if(intent==null||!home())return;
        for(String name:new String[]{"find","resume","cards","review"}){
            if(("app.weber.ydx.preview."+name).equals(intent.getAction())){
                web.evaluateJavascript("Space.shortcut('"+name+"')",null);
                intent.setAction(Intent.ACTION_MAIN); break;
            }
        }
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);setIntent(intent);shortcut(intent);
    }
    private Uri photo;
    private boolean word, ready;
    private TextToSpeech speech;
    private String toRead="";
    private WebView paper;
    private AlertDialog dialog;

    @Override public void onConfigurationChanged(android.content.res.Configuration cfg){
        super.onConfigurationChanged(cfg);
        if(home())web.evaluateJavascript("if(typeof Flow!=='undefined') Flow.style()",null);
    }
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        Photo.clear(this);
        copy47 = new StudyCopy47(getApplicationContext());
        web = new WebView(this);
        setContentView(web);
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::userBack);
        }
        // System bars are inset by the Activity. The keyboard resizes the WebView.
        web.setBackgroundColor(0xfff4f6f9);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(true); // No popup handler is provided.
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){localPage=false;localLoading=HOME.equals(url);}
            @Override public void onPageFinished(WebView view,String url){localPage=HOME.equals(url);localLoading=false;if(localPage&&APP.equals(HOME)){
                web.evaluateJavascript("if(typeof Flow!=='undefined') Flow.style()",null);shortcut(getIntent());
            }}
            // POST form submissions can bypass shouldOverrideUrlLoading.
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                if (req.isForMainFrame() && APP.equals(HOME) && APP.equals(req.getUrl().toString()) && "GET".equals(req.getMethod())) {
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", 200, "OK",
                            java.util.Collections.singletonMap("Cache-Control", "no-store"), getAssets().open("index.html"));
                    } catch (java.io.IOException error) {
                        return new WebResourceResponse("text/plain", "UTF-8", 500, "Missing asset", null, null);
                    }
                }
                String address=req.getUrl().toString();
                String base="https://appassets.androidplatform.net/assets/ocr41/";
                if(!req.isForMainFrame()&&"GET".equals(req.getMethod())&&address.startsWith(base)){
                    String name=address.substring(base.length());
                    if(java.util.Arrays.asList("tesseract.min.js","worker.min.js","tesseract-core-lstm.wasm.js","chi_sim.traineddata.gz","eng.traineddata.gz").contains(name)){
                        try{return new WebResourceResponse("application/octet-stream",null,getAssets().open("ocr41/"+name));}
                        catch(java.io.IOException e){return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,null);}
                    }
                }
                if ("appassets.androidplatform.net".equalsIgnoreCase(req.getUrl().getHost()) ||
                    (req.isForMainFrame() && !HOME.equals(req.getUrl().toString()))) {
                    return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked", null, null);
                }
                return null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return !req.isForMainFrame() || !HOME.equals(req.getUrl().toString());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (pending != null || export != null) { cb.onReceiveValue(null); return true; }
                pending = cb;
                if(params.isCaptureEnabled()){
                    Photo.clear(Main.this);
                    photo=Photo.fresh(Main.this);
                    Intent shot=new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE)
                        .putExtra(android.provider.MediaStore.EXTRA_OUTPUT,photo)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                    shot.setClipData(android.content.ClipData.newRawUri("exam",photo));
                    try{startActivityForResult(shot,OPEN);return true;}
                    catch(ActivityNotFoundException|SecurityException ex){photo=null;Photo.clear(Main.this);toast("无法启动相机，请选择照片");}
                }
                // Providers often report .md, .csv or .json as generic binary data.
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE)
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(intent, OPEN); }
                catch (ActivityNotFoundException | SecurityException e) {
                    pending = null;
                    cb.onReceiveValue(null);
                    toast("无法打开文件选择器");
                }
                return true;
            }
            @Override public boolean onJsConfirm(WebView v, String url, String msg, JsResult result) {
                return showMessage(msg, result, true);
            }
            @Override public boolean onJsAlert(WebView v, String url, String msg, JsResult result) {
                return showMessage(msg, result, false);
            }
        });
        web.addJavascriptInterface(new ExportBridge(), "YdxAndroid");
        web.loadUrl(HOME);
    }

    private boolean showMessage(String msg, JsResult result, boolean confirm) {
        if (isFinishing() || isDestroyed()) { result.cancel(); return true; }
        AlertDialog.Builder builder = new AlertDialog.Builder(this).setTitle("医定行")
            .setMessage(msg).setPositiveButton(confirm ? "确认" : "知道了", (d, i) -> result.confirm())
            .setOnCancelListener(d -> result.cancel());
        if (confirm) builder.setNegativeButton("取消", (d, i) -> result.cancel());
        dialog = builder.show();
        return true;
    }

    private void toast(String text) {
        if (!isFinishing() && !isDestroyed()) Toast.makeText(this, text, Toast.LENGTH_SHORT).show();
    }

    private final java.util.concurrent.ConcurrentMap<String,javax.net.ssl.HttpsURLConnection> active =
        new java.util.concurrent.ConcurrentHashMap<>();
    private void replyService(String id, int code, String text) {
        if (isDestroyed() || isFinishing() || !HOME.equals(web.getUrl())) return;
        web.evaluateJavascript("Service.done("+org.json.JSONObject.quote(id)+","+code+","+
            org.json.JSONObject.quote(text).replace("\u2028","\\u2028").replace("\u2029","\\u2029")+")",null);
    }
    private void fetchService(String id, javax.net.ssl.HttpsURLConnection conn, String method, String auth, String data) {
        try {
            if (active.get(id)!=conn) return;
            conn.setUseCaches(false);
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(25000); conn.setReadTimeout(120000);
            conn.setRequestMethod(method);
            conn.setRequestProperty("Authorization", auth);
            if (!method.equals("GET")) {
                byte[] bytes=data.getBytes(StandardCharsets.UTF_8);
                if (bytes.length>128*1024*1024) throw new java.io.IOException();
                conn.setRequestProperty("Content-Type","application/json");
                conn.setDoOutput(true); conn.setFixedLengthStreamingMode(bytes.length);
                if(active.get(id)!=conn)return;
                try(OutputStream stream=conn.getOutputStream()){stream.write(bytes);}
            }
            int status=conn.getResponseCode();
            java.io.ByteArrayOutputStream result=new java.io.ByteArrayOutputStream();
            if (status>=200 && status<300 && !method.equals("PUT")) {
                int limit=(method.equals("GET")?128:5)*1024*1024;
                try(java.io.InputStream in=conn.getInputStream()){
                    byte[] buf=new byte[32768];
                    for (int count;(count=in.read(buf))!=-1;) {
                        if(active.get(id)!=conn)return;
                        if(result.size()+count>limit)throw new java.io.IOException();
                        result.write(buf,0,count);
                    }
                }
            }
            String payload=result.toString("UTF-8");
            if(active.remove(id,conn))runOnUiThread(()->replyService(id,status,payload));
        } catch (Exception ex) {
            if(active.remove(id,conn))runOnUiThread(()->replyService(id,0,""));
        } finally { conn.disconnect(); }
    }
    private boolean home(){return !isFinishing()&&!isDestroyed()&&HOME.equals(web.getUrl());}
    private void speakNow(){
        if(speech==null||!ready||toRead.isEmpty())return;
        if(speech.getVoice()==null||speech.getVoice().isNetworkConnectionRequired()){
            toast("请先安装本地中文语音包");return;
        }
        speech.speak(toRead,TextToSpeech.QUEUE_FLUSH,null,"question");
    }
    private void read(String text){
        if(!home())return;
        toRead=text.substring(0,Math.min(text.length(),TextToSpeech.getMaxSpeechInputLength()));
        if(speech!=null)speech.stop();
        if(toRead.isEmpty())return;
        if(speech!=null){speakNow();return;}
        speech=new TextToSpeech(this,status->runOnUiThread(()->{
            if(!home()||speech==null)return;
            if(status==TextToSpeech.SUCCESS&&speech.setLanguage(java.util.Locale.SIMPLIFIED_CHINESE)>=0){
                if(speech.getVoices()!=null)for(android.speech.tts.Voice v:speech.getVoices()){
                    if(!v.isNetworkConnectionRequired()&&"zh".equals(v.getLocale().getLanguage())){speech.setVoice(v);break;}
                }
                ready=true;speakNow();
            }else{speech.shutdown();speech=null;toast("请先安装本地中文语音包");}
        }));
    }
    private long pendingFocus40;
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] grants) {
        super.onRequestPermissionsResult(code,permissions,grants);
        if (code!=740)return;
        if(FocusAlarm.allowed(this))FocusAlarm.update(this,pendingFocus40);
        else Toast.makeText(this,"通知未开启，专注仍可在应用内计时",Toast.LENGTH_SHORT).show();
    }
    private void storagePage(String target) {
        if(!home()||sending||transferFile!=null||pending!=null||export!=null||target.equals(HOME))return;
        localPage=localLoading=false;
        HOME=target;
        web.loadUrl(target);
    }
    private String portalId41;
    private final CampusClient42 campus=new CampusClient42(this);
    void campusReply(String id,String value){
        if(id!=null&&home()&&APP.equals(HOME))web.evaluateJavascript("if(typeof Campus41!=='undefined')Campus41.receive("+org.json.JSONObject.quote(id)+","+org.json.JSONObject.quote(value)+")",null);
    }
    public final class ExportBridge {
        @JavascriptInterface public String studyCopy47(String action,String value) {
            if(!APP.equals(HOME)||(!localPage&&!localLoading))return "error";
            return copy47.call(action,value);
        }
        @JavascriptInterface public void campus41(String body) {
            if(body==null||body.length()>3000)return;
            runOnUiThread(()->{
                if(!home()||!APP.equals(HOME))return;
                try{
                    org.json.JSONObject op=new org.json.JSONObject(body);
                    String kind=op.getString("kind");
                    if(!kind.matches("exam|grade|schedule|room|work|course|cxexam"))return;
                    if(op.has("action")){campus.handle(op);return;}
                    if(portalId41!=null)return;
                    portalId41=op.getString("id");
                    Class<?> screen=kind.matches("work|course|cxexam")?Portal41.Study.class:Portal41.School.class;
                    startActivityForResult(new Intent(Main.this,screen).putExtra("kind",kind).putExtra("clear",op.optBoolean("clear")),141);
                }catch(Exception ex){portalId41=null;}
            });
        }
        // Only switch between the two packaged entry points, never accept a URL.
        @JavascriptInterface public String storage40(String action) {
            if(!localPage&&!localLoading)return "";
            if(LEGACY.equals(HOME)) {
                if("return".equals(action))runOnUiThread(()->storagePage(APP));
                return "";
            }
            if("legacy".equals(action)){
                if(localPage)runOnUiThread(()->storagePage(LEGACY));
                return "";
            }
            android.content.SharedPreferences prefs=getSharedPreferences("study40",MODE_PRIVATE);
            if("saved".equals(action))prefs.edit().putBoolean("present",true).apply();
            return prefs.getBoolean("present",false)?"1":"0";
        }
        @JavascriptInterface public void focus40(String v){
            final long end;
            try {end=Long.parseLong(v);}catch(Exception bad){return;}
            runOnUiThread(()->{
                if(end==-1){
                    if(!FocusAlarm.allowed(Main.this)) requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},740);
                    return;
                }
                pendingFocus40=end;
                FocusAlarm.update(Main.this,end);
            });
        }
        // JavaScript supplies bytes, never a local path or destination URI.
        @JavascriptInterface public String archive(String action,String value) {
            synchronized (Main.this) {
                if(!localPage||sending||value==null)return "请先关闭已打开的保存窗口";
                try{
                    if("begin".equals(action)){
                        resetTransfer();
                        if(value.getBytes(StandardCharsets.UTF_8).length>240||value.startsWith(".")||
                           !value.matches("(?i)[^/\\\\:\\p{Cntrl}]+\\.(ydx|md|txt|pdf|zip|tsv|png|json|docx|pptx|epub|csv|mp4|webm)"))return "文件名无效";
                        transferName=value;
                        transferFile=java.io.File.createTempFile("ydx-out-", ".part",getCacheDir());
                        transferOut=new java.io.FileOutputStream(transferFile);
                    }else if("part".equals(action)&&transferOut!=null&&value.length()>0&&value.length()<=524288&&transferFile.length()<(17L<<30)){
                        transferOut.write(Base64.decode(value,Base64.NO_WRAP));
                    }else if("end".equals(action)&&transferOut!=null&&transferFile.length()>0){
                        transferOut.close();transferOut=null;sending=true;
                        runOnUiThread(Main.this::askForTarget);
                    }else if("cancel".equals(action)){resetTransfer();}
                    else{resetTransfer();return "文件未准备好，请重试";}
                    return "ok";
                }catch(Exception e){resetTransfer();return "无法导出，请检查存储空间";}
            }
        }
        // IndexedDB is owned by the WebView process. Keep the most recent
        // focus transition in the app's own private storage as well.
        @JavascriptInterface public synchronized String groveCheckpoint(String op,String meta,String rows) {
            if((!localPage&&!localLoading)||op==null)return "";
            try {
                android.content.SharedPreferences file=getSharedPreferences("focus36",MODE_PRIVATE);
                if(op.equals("read"))return file.getString("state","");
                if(op.equals("history"))return file.getString("rows","[]");
                if(!op.equals("save")||meta==null||meta.length()>1024*1024||
                   rows==null||rows.length()>12*1024*1024)return "";
                android.content.SharedPreferences.Editor change=file.edit().putString("state",meta);
                if(!rows.isEmpty())change.putString("rows",rows);
                return change.commit()?"ok":"";
            } catch(RuntimeException ex){return "";}
        }
        @JavascriptInterface public boolean night41(){
            return (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
                == android.content.res.Configuration.UI_MODE_NIGHT_YES;
        }
        @JavascriptInterface public void appearance(String tone) {
            runOnUiThread(() -> {
                if (!home()) return;
                boolean dark="dark".equals(tone);
                int bg=dark?0xff101317:("paper".equals(tone)?0xfff7f3eb:0xfff4f6f9);
                web.setBackgroundColor(bg);
                int bottom=dark?0xff1d1e20:("paper".equals(tone)?0xfffffdf7:0xffffffff);
                if(tone!=null && tone.matches("(mist|paper|dark)\\|[0-9]{1,8}\\|[0-9]{1,8}")){
                    String[] rgb=tone.split("\\|");
                    bg=0xff000000 | Integer.parseInt(rgb[1]);
                    bottom=0xff000000 | Integer.parseInt(rgb[2]);
                }
                getWindow().setStatusBarColor(bg);
                getWindow().setNavigationBarColor(bottom);
                android.view.View decor=getWindow().getDecorView();
                int upper=android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                int lower=android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                int current=decor.getSystemUiVisibility() & ~(upper | lower);
                if(android.graphics.Color.luminance(bg)>.33) current |= upper;
                if(android.graphics.Color.luminance(bottom)>.33) current |= lower;
                decor.setSystemUiVisibility(current);
            });
        }
        @JavascriptInterface public synchronized String remember(String action,String url,String value){
            final String alias="ydx-model-v1";
            try{
                java.security.KeyStore ks=java.security.KeyStore.getInstance("AndroidKeyStore");
                ks.load(null);
                android.content.SharedPreferences prefs=getSharedPreferences("model",MODE_PRIVATE);
                if("delete".equals(action)){
                    if(ks.containsAlias(alias))ks.deleteEntry(alias);
                    return prefs.edit().clear().commit()?"ok":"";
                }
                if(url==null||!url.startsWith("https://")||url.length()>4096)return "";
                Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
                if("save".equals(action)&&value!=null&&!value.isEmpty()&&value.length()<=4096){
                    if(!ks.containsAlias(alias)){
                        javax.crypto.KeyGenerator generator=javax.crypto.KeyGenerator.getInstance("AES","AndroidKeyStore");
                        generator.init(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
                            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
                        generator.generateKey();
                    }
                    cipher.init(Cipher.ENCRYPT_MODE,ks.getKey(alias,null));
                    cipher.updateAAD(url.getBytes(StandardCharsets.UTF_8));
                    String data=Base64.encodeToString(cipher.doFinal(value.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);
                    return prefs.edit().putString("iv",Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP)).putString("data",data).commit()?"ok":"";
                }
                if("read".equals(action)&&ks.containsAlias(alias)&&prefs.contains("data")){
                    cipher.init(Cipher.DECRYPT_MODE,ks.getKey(alias,null),new javax.crypto.spec.GCMParameterSpec(128,Base64.decode(prefs.getString("iv",""),Base64.NO_WRAP)));
                    cipher.updateAAD(url.getBytes(StandardCharsets.UTF_8));
                    return new String(cipher.doFinal(Base64.decode(prefs.getString("data",""),Base64.NO_WRAP)),StandardCharsets.UTF_8);
                }
            }catch(Exception ignored){}
            return "";
        }
        @JavascriptInterface public void feel(String kind){runOnUiThread(()->{
            if(home())web.performHapticFeedback("wrong".equals(kind)?android.view.HapticFeedbackConstants.LONG_PRESS:android.view.HapticFeedbackConstants.CLOCK_TICK);
        });}
        @JavascriptInterface public void readText(String text){if(text!=null)runOnUiThread(()->read(text));}
        @JavascriptInterface public void documentFile(String filename,String data){
            if(data==null||data.length()>90000000||filename==null||filename.contains("/")||filename.contains("\\"))return;
            final String mime;
            if(filename.endsWith(".docx")&&data.startsWith("UEs"))mime="application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            else if(filename.endsWith(".json"))mime="application/json";
            else if(filename.endsWith(".tsv"))mime="text/tab-separated-values";
            else return;
            runOnUiThread(()->{
                if(!home()||pending!=null||export!=null)return;
                word=true;export=data;
                Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mime).putExtra(Intent.EXTRA_TITLE,filename);
                try{startActivityForResult(intent,SAVE);}
                catch(ActivityNotFoundException|SecurityException ex){word=false;export=null;toast("无法选择保存位置");}
            });
        }
        @JavascriptInterface public void printPaper(String html){
            if(html==null||html.length()>48000000)return;
            runOnUiThread(()->{
                if(!home())return;
                if(paper!=null)paper.destroy();
                paper=new WebView(Main.this);
                paper.getSettings().setBlockNetworkLoads(true);
                paper.getSettings().setAllowContentAccess(false);paper.getSettings().setAllowFileAccess(false);
                paper.setWebViewClient(new WebViewClient(){
                    @Override public void onPageFinished(WebView v,String url){
                        if(v!=paper||!home())return;
                        v.setWebViewClient(new WebViewClient());
                        try{
                            PrintManager manager=(PrintManager)getSystemService(PRINT_SERVICE);
                            manager.print("医定行试卷",v.createPrintDocumentAdapter("医定行试卷"),new PrintAttributes.Builder().build());
                        }catch(Exception ex){toast("无法启动系统打印服务");}
                    }
                });
                paper.loadDataWithBaseURL(null,html,"text/html","UTF-8",null);
            });
        }
        @JavascriptInterface public void requestService(String id,String target,String method,String auth,String data){
            if(id==null||!id.matches("[a-z0-9]{1,100}"))return;
            runOnUiThread(()->{
                if (isDestroyed() || isFinishing() || !HOME.equals(web.getUrl())) return;
                try{
                    java.net.URL url=new java.net.URL(target);
                    boolean model="POST".equals(method)&&auth.startsWith("Bearer ")&&data.startsWith("{");
                    model|="GET".equals(method)&&("https://api.deepseek.com/models".equals(target)||"https://api.deepseek.com/user/balance".equals(target))&&auth.startsWith("Bearer ")&&data.isEmpty();
                    boolean dav=auth.startsWith("Basic ")&&url.getPath().endsWith(".json")&&url.getQuery()==null&&
                        (("PUT".equals(method)&&data.startsWith("{"))||("GET".equals(method)&&data.isEmpty()));
                    if (!"https".equals(url.getProtocol())||url.getUserInfo()!=null||url.getHost().isEmpty()||
                        url.getRef()!=null||auth.contains("\r")||auth.contains("\n")||(!model&&!dav)||active.size()>=6)
                        throw new IllegalArgumentException();
                    javax.net.ssl.HttpsURLConnection conn=(javax.net.ssl.HttpsURLConnection)url.openConnection();
                    if(active.putIfAbsent(id,conn)!=null)throw new IllegalArgumentException();
                    new Thread(()->fetchService(id,conn,method,auth,data),"ydx-service").start();
                }catch(Exception ex){replyService(id,0,"");}
            });
        }
        @JavascriptInterface public void cancelService(String id){
            if(id==null)return;
            runOnUiThread(()->{
                javax.net.ssl.HttpsURLConnection conn=active.remove(id);
                if(conn!=null)new Thread(conn::disconnect).start();
            });
        }
        @JavascriptInterface public void saveBackup(String json) {
            // Never accept a destination from JavaScript. Only the user's document picker may grant one.
            if (json == null || !json.trim().startsWith("{") || !json.trim().endsWith("}")) {
                runOnUiThread(() -> toast("备份内容无效")); return;
            }
            runOnUiThread(() -> {
                if (isDestroyed() || isFinishing() || pending != null || export != null || !HOME.equals(web.getUrl())) return;
                export = json;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE, "医定行备份.json");
                try { startActivityForResult(intent, SAVE); }
                catch (ActivityNotFoundException | SecurityException e) {
                    export = null;
                    toast("无法选择保存位置，请改用复制备份");
                }
            });
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        if(code==141){
            String id=portalId41;portalId41=null;
            String value=result==RESULT_OK&&data!=null?data.getStringExtra("records"):"";
            campusReply(id,value);
            return;
        }
        super.onActivityResult(code, result, data);
        if (code == ARCHIVE) {
            finishTransfer(result==RESULT_OK&&data!=null?data.getData():null);
            return;
        }
        if (code == OPEN && pending != null) {
            Uri[] selected = WebChromeClient.FileChooserParams.parseResult(result, data);
            if (result == RESULT_OK && data != null && data.getClipData() != null) {
                selected = new Uri[data.getClipData().getItemCount()];
                for (int i = 0; i < selected.length; i++) selected[i] = data.getClipData().getItemAt(i).getUri();
            }
            if(photo!=null){
                selected=result==RESULT_OK?new Uri[]{photo}:null;
                if(selected==null) Photo.clear(this);
                photo=null;
            }
            if (selected != null) for (Uri u : selected) {
                if (u == null || !"content".equals(u.getScheme())) { selected = null; break; }
            }
            ValueCallback<Uri[]> cb = pending;
            pending = null;
            cb.onReceiveValue(selected);
        } else if (code == SAVE && export != null) {
            final boolean doc=word;word=false;
            String json = export;
            export = null;
            if (result != RESULT_OK || data == null || data.getData() == null) return;
            Uri dest = data.getData();
            if (!"content".equals(dest.getScheme())) { toast("未能保存备份"); return; }
            new Thread(() -> {
                try {
                    try (OutputStream stream = getContentResolver().openOutputStream(dest, "wt")) {
                        if (stream == null) throw new java.io.IOException();
                        stream.write(doc?Base64.decode(json,Base64.DEFAULT):json.getBytes(StandardCharsets.UTF_8));
                    }
                    runOnUiThread(() -> toast(doc?"文档已保存":"备份已保存"));
                } catch (Exception e) { runOnUiThread(() -> toast("保存失败，请重试")); }
            }).start();
        }
    }

    private boolean pendingBack;
    private void userBack() {
        if (LEGACY.equals(HOME)){storagePage(APP);return;}
        if (pendingBack) return;
        if (!home()) { moveTaskToBack(true); return; }
        pendingBack=true;
        web.evaluateJavascript("typeof appBack==='function' && appBack()", value -> {
            pendingBack=false;
            if (!isFinishing() && !isDestroyed() && "false".equals(value)) moveTaskToBack(true);
        });
    }
    @Override public void onBackPressed() { userBack(); }

    @Override protected void onDestroy() {
        campus.close();
        if (dialog != null && dialog.isShowing()) dialog.cancel();
        if (pending != null) pending.onReceiveValue(null);
        for(javax.net.ssl.HttpsURLConnection conn:active.values())new Thread(conn::disconnect).start();
        active.clear();
        if(speech!=null){speech.stop();speech.shutdown();speech=null;}
        if(paper!=null)paper.destroy();
        Photo.clear(this);
        localPage=false;localLoading=false;resetTransfer();
        if(copy47!=null)copy47.close();
        web.removeJavascriptInterface("YdxAndroid");
        web.destroy();
        super.onDestroy();
    }
}
