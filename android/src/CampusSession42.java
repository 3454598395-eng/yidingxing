package app.weber.ydx.preview;

import android.app.*;
import android.content.*;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.*;
import android.text.InputType;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.*;

/**
 * A private, bound service per portal. Valid sessions refresh without launching
 * an activity. Only an explicit login/settings request can display a window.
 * The portal WebView has no application JavaScript bridge.
 */
public abstract class CampusSession42 extends Service {
    public static final class School extends CampusSession42 {}
    public static final class Study extends CampusSession42 {}
    public static final class SchoolWindow extends Screen {}
    public static final class StudyWindow extends Screen {}
    static final int START=1,CANCEL=2,SHOW=3,PART=4,END=5,PHASE=6;
    private static Job current;
    private boolean school;
    private LoginVault42 vault;
    private final Messenger binder=new Messenger(new Handler(Looper.getMainLooper(),this::message));
    @Override public void onCreate(){
        super.onCreate();
        school=this instanceof School;
        vault=new LoginVault42(this,school);
    }
    @Override public IBinder onBind(Intent intent){return binder.getBinder();}
    @Override public boolean onUnbind(Intent intent){
        if(current!=null)current.finish("cancel");
        return false;
    }
    @Override public void onDestroy(){
        if(current!=null)current.finish("cancel");
        super.onDestroy();
    }
    private boolean message(Message message){
        if(message.sendingUid!=android.os.Process.myUid()||message.replyTo==null)return true;
        String payload=message.getData().getString("payload","");
        if(message.what==CANCEL){
            if(current!=null&&payload.equals(current.id)&&message.replyTo.equals(current.client))current.finish("cancel");
        }else if(message.what==START){
            try {
                Job next=new Job(message.replyTo,new JSONObject(payload));
                if(current!=null){next.answer("busy");return true;}
                current=next;
                next.start();
            }catch(Exception e){if(current!=null&&message.replyTo.equals(current.client))current.finish("storage");}
        }
        return true;
    }
    private static Object decode(String value)throws JSONException{
        if(value==null)throw new JSONException("empty");
        return new JSONTokener(value).nextValue();
    }
    private final class Job {
        final Messenger client;
        final String id,action;
        final JSONObject options,parts=new JSONObject();
        final boolean silent, noRenew;
        final Handler timer=new Handler(Looper.getMainLooper());
        JSONObject config;WebView web;MutableContextWrapper context;
        Screen screen;
        String step="",progress="",semesterID="";
        int version,sequence,reroutes,formProbes;
        boolean interactive,roomAuth,loginTried,attempted,opening,manual,loading;
        String[] steps;
        JSONArray targets=new JSONArray();
        JSONObject courseTarget;
        int targetCount;
        long batchStart;
        final Runnable timeout=()->failure("timeout");
        Job(Messenger reply,JSONObject op)throws Exception{
            client=reply;id=op.getString("id");action=op.getString("action");
            silent=op.optBoolean("silent");noRenew=op.optBoolean("noRenew");
            options=op.getJSONObject("options");
        }
        void send(int what,String data)throws RemoteException{
            Message m=Message.obtain(null,what);
            if(data!=null){Bundle b=new Bundle();b.putString("payload",data);m.setData(b);}
            client.send(m);
        }
        void answer(String error){
            try{
                JSONObject result=new JSONObject().put("action",action).put("saved",vault.saved())
                    .put("paused",vault.paused()).put("interactive",interactive).put("renewed",attempted).put("parts",parts);
                if(error!=null)result.put("error",error);
                String value=result.toString();
                for(int pos=0;pos<value.length();pos+=24000)
                    send(PART,value.substring(pos,Math.min(value.length(),pos+24000)));
                send(END,null);
            }catch(Exception ignored){}
        }
        void finish(String error){
            if(current!=this)return;
            current=null;version++;timer.removeCallbacksAndMessages(null);
            if(screen!=null){screen.job=null;screen.finish();screen=null;}
            if(web!=null){
                web.setWebViewClient(new WebViewClient());
                web.stopLoading();
                ViewParent parent=web.getParent();
                if(parent instanceof ViewGroup)((ViewGroup)parent).removeView(web);
                context.setBaseContext(CampusSession42.this);
                web.destroy();web=null;
            }
            answer(error);
        }
        void start()throws Exception{
            if(action.equals("status")){finish(null);return;}
            if(action.equals("forget")){finish(vault.erase()?null:"storage");return;}
            if(action.equals("settings")){show();return;}
            Portal41.prepare(school);
            if(action.equals("clear")){clearWeb(vault.erase());return;}
            try(InputStream source=getAssets().open("Campus41.json");ByteArrayOutputStream buffer=new ByteArrayOutputStream()){
                byte[] data=new byte[8192];
                for(int n;(n=source.read(data))!=-1;)buffer.write(data,0,n);
                config=new JSONObject(new String(buffer.toByteArray(),StandardCharsets.UTF_8));
            }
            context=new MutableContextWrapper(CampusSession42.this);
            web=new WebView(context);
            WebSettings prefs=web.getSettings();
            prefs.setJavaScriptEnabled(true);prefs.setDomStorageEnabled(true);
            prefs.setAllowContentAccess(false);prefs.setAllowFileAccess(false);
            prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            prefs.setJavaScriptCanOpenWindowsAutomatically(false);prefs.setSaveFormData(false);
            web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
            web.setWebViewClient(new Client());
            // An unattached WebView still needs a viewport for responsive login
            // pages and for determining which controls are visible.
            android.util.DisplayMetrics metrics=getResources().getDisplayMetrics();
            web.measure(View.MeasureSpec.makeMeasureSpec(metrics.widthPixels,View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(metrics.heightPixels,View.MeasureSpec.EXACTLY));
            web.layout(0,0,metrics.widthPixels,metrics.heightPixels);
            steps=action.equals("rooms")?new String[]{"room"}:school?
                new String[]{"home","schedule","exam","grade","room"}:new String[]{"course","work","cxexam"};
            load(steps[0]);
        }
        boolean saveCredentials(String account,String password){return vault.save(account,password);}
        void clearWeb(boolean success){
            Portal41.prepare(school);
            context=new MutableContextWrapper(CampusSession42.this);
            web=new WebView(context);
            web.clearCache(true);web.clearHistory();web.clearFormData();
            WebStorage.getInstance().deleteAllData();
            CookieManager store=CookieManager.getInstance();
            store.removeAllCookies(ignored->{store.flush();finish(success?null:"storage");});
        }
        void status(String text){
            progress=text;
            if(!step.isEmpty())try{send(PHASE,step);}catch(Exception ignored){}
            if(screen!=null)screen.note.setText(text);
        }
        void returnToApp(){
            if(screen==null)return;
            if(web!=null){
                ViewParent parent=web.getParent();
                if(parent instanceof ViewGroup)((ViewGroup)parent).removeView(web);
                context.setBaseContext(CampusSession42.this);
            }
            screen.job=null;screen.finish();screen=null;opening=false;
        }
        void show(){
            if(opening||screen!=null)return;
            opening=true;
            try{send(SHOW,null);}catch(Exception e){finish("cancel");}
        }
        void load(String target){
            if(current!=this)return;
            version++;step=target;loading=true;manual=false;
            timer.removeCallbacksAndMessages(null);
            timer.postDelayed(timeout,20000);
            String url=config.optJSONObject("steps").optString(target,"");
            if(!CampusPolicy42.trusted(url,school,false)){finish("page");return;}
            String item=target.equals("home")?"教务首页":target.equals("course")?"课程":target.equals("schedule")?"课表":
                target.equals("exam")?"考试":target.equals("grade")?"成绩":target.startsWith("room")?"空教室":
                target.equals("login")?"登录页":target.equals("work")?"作业":"考试";
            status("正在读取"+item+" · "+(sequence+1)+" / "+steps.length);
            web.loadUrl(url);
        }
        final class Client extends WebViewClient {
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
                if(!req.isForMainFrame()&&"about:blank".equals(req.getUrl().toString()))return false;
                boolean block=!CampusPolicy42.trusted(req.getUrl().toString(),school,false);
                if(block&&req.isForMainFrame())status("请在当前官方窗口继续操作");
                return block;
            }
            @Override public void onPageStarted(WebView v,String url,Bitmap icon){
                if(current!=Job.this)return;
                version++;loading=true;
                if(!CampusPolicy42.trusted(url,school,false)){v.stopLoading();finish("page");}
            }
            @Override public void onPageFinished(WebView v,String url){
                if(current!=Job.this||!loading||url==null||!url.equals(v.getUrl())||!CampusPolicy42.trusted(url,school,false))return;
                loading=false;
                later(320,()->collect(false));
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError e){
                if(req.isForMainFrame()&&current==Job.this&&req.getUrl().toString().equals(v.getUrl()))failure("network");
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest req,WebResourceResponse e){
                if(req.isForMainFrame()&&current==Job.this&&req.getUrl().toString().equals(v.getUrl())&&e.getStatusCode()>=500)
                    failure("network");
            }
            @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail detail){
                if(current==Job.this)finish("network");
                return true;
            }
        }
        void later(long wait,Runnable work){
            int captured=version;
            timer.postDelayed(()->{if(current==this&&version==captured)work.run();},wait);
        }
        void collect(boolean poll){
            if(current!=this||loading)return;
            String url=web.getUrl();
            if(!CampusPolicy42.trusted(url,school,false)){finish("page");return;}
            int captured=version;
            // A login can redirect directly to the original authenticated API.
            if(step.equals("login")&&"mooc1-api.chaoxing.com".equals(Uri.parse(url).getHost()))step="course";
            String target=step.equals("roomAuth")?"room":step;
            if((target.equals("schedule")||target.equals("exam")||target.equals("grade"))&&!semesterID.isEmpty()){
                try{options.put("semester",semesterID);}catch(Exception ignored){}
            }else options.remove("semester");
            String input=options.toString();
            if(target.equals("progress")){
                if(!CampusPolicy42.progressPage(url)||courseTarget==null){failure("page");return;}
                input="{\"pEnc\":"+JSONObject.quote(courseTarget.optString("pEnc",""))+"}";
            }
            String js="("+config.optString("collector")+"\n)("+JSONObject.quote(target)+","+input+","+(poll?"'poll'":"'start'")+")";
            web.evaluateJavascript(js,value->{
                if(current!=this||captured!=version||!url.equals(web.getUrl()))return;
                try{
                    JSONObject result=new JSONObject((String)decode(value));
                    if(result.optBoolean("wait")){later(350,()->collect(true));return;}
                    String error=result.optString("error","");
                    JSONObject info=result.optJSONObject("meta");
                    if(info!=null&&(step.equals("schedule")||step.equals("home"))&&info.optString("semester","").matches("[0-9]{1,10}"))
                        semesterID=info.optString("semester");
                    if(step.equals("progress")){progressResult(result,error);return;}
                    if(error.equals("login") || error.equals("page")&&step.equals("course")&&!loginTried){later(650,this::login);return;}
                    if(error.equals("page")&&step.equals("home")&&android.net.Uri.parse(url).getPath().startsWith("/eams/")&&!url.toLowerCase().contains("login")){
                        manual=false;returnToApp();next(new JSONObject().put("error","page"));return;
                    }
                    if(!error.isEmpty()&&info!=null&&target.equals("room")&&!error.equals("login")){
                        next(new JSONObject().put("error", error).put("meta",info));return;
                    }
                    if(error.equals("page")&&step.equals("home")&&!silent){waitForLogin("login");return;}
                    if(!error.isEmpty()){failure(error.matches("busy|network")?error:"page");return;}
                    if(result.optBoolean("ready")&&("login".equals(step)||"course".equals(step))){
                        if(++reroutes>2){failure("login");return;}
                        load("course");return;
                    }
                    if(result.optBoolean("ready")&&"home".equals(step)||result.has("records")&&
                        (result.getJSONArray("records").length()>0||result.optBoolean("verifiedEmpty"))){
                        if(step.equals("course") && result.optJSONArray("progressTargets")!=null){
                            targets=result.getJSONArray("progressTargets");
                        }
                        if(result.toString().length()>260000){failure("page");return;}
                        JSONObject clean=new JSONObject();
                        for(String k:new String[]{"records","ready","meta","verifiedEmpty"})if(result.has(k))clean.put(k,result.get(k));
                        if(vault.paused()&&step.matches("home|schedule|course"))vault.renewed();
                        manual=false;returnToApp();
                        next(clean);
                    }else failure("page");
                }catch(Exception e){failure("page");}
            });
        }
        void next(JSONObject result){
            if(current!=this)return;
            try{parts.put(steps[sequence],result);}catch(Exception e){finish("page");return;}
            if(++sequence==steps.length){batchStart=SystemClock.elapsedRealtime();progressNext();}
            else if(school){timer.removeCallbacksAndMessages(null);later(700,()->load(steps[sequence]));}
            else load(steps[sequence]);
        }
        void progressNext(){
            if(current!=this)return;
            timer.removeCallbacksAndMessages(null);version++;
            courseTarget=null;
            if(targetCount>=Math.min(8,targets.length()) || SystemClock.elapsedRealtime()-batchStart>=40000){
                finish(null);return;
            }
            courseTarget=targets.optJSONObject(targetCount++);
            String url=courseTarget!=null?courseTarget.optString("url",""):"";
            if(!CampusPolicy42.progressPage(url)){progressNext();return;}
            step="progress";loading=true;
            status("正在更新课程进度 · "+targetCount+" / "+Math.min(8,targets.length()));
            timer.postDelayed(timeout,13500);
            later(550,()->web.loadUrl(url));
        }
        void progressResult(JSONObject result,String error){
            if(current!=this)return;
            if(error.equals("busy")||error.equals("login")||error.equals("timeout")){finish(null);return;}
            try{
                JSONArray row=result.getJSONArray("records").getJSONArray(0);
                JSONArray courses=parts.getJSONObject("course").getJSONArray("records");
                JSONArray dest=courses.getJSONArray(courseTarget.getInt("index"));
                if(row.length()==3)for(int k=0;k<3;k++)dest.put(k+3,row.getString(k));
            }catch(Exception ignored){}
            progressNext();
        }
        void failure(String error){
            if(current!=this)return;
            if(step.equals("progress")){progressResult(null,error);return;}
            if(error.equals("busy")){
                if(school&&sequence>0&&sequence<steps.length-1){
                    try{while(sequence<steps.length-1)parts.put(steps[sequence++],new JSONObject().put("error","busy"));}catch(Exception ignored){}
                    load("room");return;
                }
                finish(error);return;
            }
            if(step.equals("cxexam")&&!error.equals("login")){load("cxtable");return;}
            if(sequence==0){finish(error);return;}
            try{next(new JSONObject().put("error",error));}catch(Exception e){finish(error);}
        }
        void login(){
            if(current!=this||loading)return;
            if(step.equals("room")&&!roomAuth){roomAuth=true;load("roomAuth");return;}
            if(step.equals("course")&&!loginTried&&!manual&&!attempted&&!"passport2.chaoxing.com".equals(Uri.parse(web.getUrl()).getHost())){
                loginTried=true;load("login");return;
            }
            if(sequence>0&&!(step.equals("schedule")&&parts.optJSONObject("home")!=null&&!parts.optJSONObject("home").optBoolean("ready"))){failure("login");return;}
            if(!silent&&manual){waitForLogin("登录成功后将自动更新");return;}
            if(!attempted&&!noRenew&&vault.allowed()&&CampusPolicy42.trusted(web.getUrl(),school,true)){
                checkForm();return;
            }
            if(attempted)waitForLogin("verify");
            else waitForLogin(!noRenew&&vault.saved()&&!vault.allowed()?"paused":"login");
        }
        // Do not consume a credential attempt before a hydrated, safe form
        // is present. Verification and sign-in failures always go to the user.
        void checkForm(){
            int captured=version;
            String url=web.getUrl();
            String probe="("+config.optString("renew")+"\n)("+school+",null,null,true)";
            web.evaluateJavascript(probe,value->{
                if(current!=this||version!=captured||loading||!url.equals(web.getUrl())||attempted||manual)return;
                if("\"missing\"".equals(value)&&formProbes++<5){later(350,this::login);return;}
                if("\"ready\"".equals(value)){renew();return;}
                waitForLogin("verify");
            });
        }
        void renew(){
            if(current!=this||attempted||loading||!CampusPolicy42.trusted(web.getUrl(),school,true))return;
            int captured=version;
            attempted=true;
            try{
                JSONArray pair=vault.reserve();
                if(!CampusPolicy42.trusted(web.getUrl(),school,true)){waitForLogin("verify");return;}
                String code="("+config.getString("renew")+"\n)("+school+","+JSONObject.quote(pair.getString(0))+","+JSONObject.quote(pair.getString(1))+")";
                web.evaluateJavascript(code,encoded->{
                    if(current!=this||version!=captured)return;
                    if("\"sent\"".equals(encoded)){
                        status("正在等待官方认证…");
                        later(3500,()->collect(false));
                    }else waitForLogin("\"verify\"".equals(encoded)?"verify":"savedFailed");
                });
            }catch(Exception e){waitForLogin("savedFailed");}
        }
        void waitForLogin(String reason){
            if(silent){failure(reason);return;}
            if(action.equals("sync"))interactive=true;
            manual=true;timer.removeCallbacks(timeout);
            status(reason.equals("verify")?"请完成官网验证，自动续登已暂停":"请在官方页面登录，成功后自动读取");
            show();
        }
    }

    public abstract static class Screen extends Activity {
        Job job;
        TextView note;
        LinearLayout root;
        int fg,dim,bg,accent;
        private int dp(int v){return Math.round(getResources().getDisplayMetrics().density*v);}
        private TextView text(String label,int size,int color){
            TextView v=new TextView(this);v.setTextSize(size);v.setTextColor(color);
            v.setText(label);v.setPadding(dp(18),dp(10),dp(18),dp(10));return v;
        }
        private Button button(String title,Runnable tap){
            Button b=new Button(this,null,android.R.attr.borderlessButtonStyle);
            b.setText(title);b.setTextSize(15);b.setTextColor(accent);b.setMinimumWidth(0);b.setMinWidth(0);
            b.setPadding(dp(8),0,dp(8),0);b.setOnClickListener(v->tap.run());return b;
        }
        private EditText field(String hint,boolean secret){
            EditText f=new EditText(this);
            f.setTextSize(17);f.setTextColor(fg);f.setHintTextColor(dim);f.setHint(hint);
            f.setSaveEnabled(false);f.setSingleLine(true);
            f.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
            f.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS|
                    (secret?InputType.TYPE_TEXT_VARIATION_PASSWORD:InputType.TYPE_TEXT_VARIATION_NORMAL));
            f.setImeOptions(android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,dp(58));
            lp.setMargins(dp(18),dp(4),dp(18),dp(4));root.addView(f,lp);
            return f;
        }
        @Override protected void onCreate(Bundle bundle){
            super.onCreate(bundle);
            job=current;
            if(job==null||job.screen!=null||!job.id.equals(getIntent().getStringExtra("request"))){
                job=null;finish();return;
            }
            job.screen=this;
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            boolean night=(getResources().getConfiguration().uiMode&48)==32;
            boolean school=this instanceof SchoolWindow;
            fg=night?0xfff5f6f6:0xff1d2827;bg=night?0xff181d1e:0xfff6f8f8;
            dim=night?0xffb4c1c0:0xff536363;
            accent=school?(night?0xff7eebcc:0xff076b5e):(night?0xffb1c8ff:0xff385d9f);
            getWindow().setStatusBarColor(bg);getWindow().setNavigationBarColor(bg);
            if(night)getWindow().getDecorView().setSystemUiVisibility(0);
            root=new LinearLayout(this);root.setFitsSystemWindows(true);root.setBackgroundColor(bg);
            root.setOrientation(LinearLayout.VERTICAL);setContentView(root);
            boolean settings=job.action.equals("settings");
            LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);
            root.addView(bar,new LinearLayout.LayoutParams(-1,dp(54)));
            bar.addView(button("取消",()->{if(job!=null)job.finish("cancel");}));
            String name=school?"教务":"学习通";
            TextView title=text(name+(settings?"自动续登":"登录"),17,fg);
            title.setGravity(Gravity.CENTER);
            bar.addView(title,new LinearLayout.LayoutParams(0,-2,1));
            note=text(job.progress,14,dim);
            if(settings){
                bar.addView(new View(this),new LinearLayout.LayoutParams(dp(64),1));
                root.addView(text("仅在"+name+"登录失效时尝试续登。账号和密码使用本机密钥加密保存。遇到验证或登录失败会暂停，请回到官方页面完成验证。",15,dim));
                EditText account=field("账号",false),password=field("密码",true);
                Button save=button("保存并启用自动续登",()->{});
                save.setOnClickListener(v->{
                    if(job==null)return;
                    String user=account.getText().toString().trim(),pass=password.getText().toString();
                    if(user.isEmpty()||pass.isEmpty()||user.length()>240||pass.length()>512){
                        note.setText("请检查账号和密码");return;
                    }
                    save.setEnabled(false);
                    if(!job.saveCredentials(user,pass)){
                        note.setText("无法加密保存，请检查系统锁屏设置");save.setEnabled(true);return;
                    }
                    account.setText("");password.setText("");
                    // Keep valid website data when enabling or changing renewal.
                    // Only an explicit sign-out is allowed to clear the session.
                    job.finish(null);
                });
                root.addView(save,new LinearLayout.LayoutParams(-1,dp(56)));
                root.addView(note);
            }else{
                bar.addView(button("继续同步",()->{
                    if(job==null)return;
                    String target=job.step.startsWith("room")?"room":school?"home":"course";
                    if(job.sequence>0&&!target.equals("room"))job.sequence=0;
                    job.load(target);
                }));
                note.setGravity(Gravity.CENTER);root.addView(note);
                job.context.setBaseContext(this);
                root.addView(job.web,new LinearLayout.LayoutParams(-1,0,1));
                job.web.requestFocus();
            }
        }
        @Override protected void onDestroy(){
            if(job!=null){job.screen=null;job.finish("cancel");job=null;}
            super.onDestroy();
        }
    }
}
