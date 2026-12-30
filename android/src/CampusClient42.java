package app.weber.ydx.preview;

import android.content.*;
import android.os.*;
import org.json.*;
import java.util.HashMap;

/** The study WebView only exchanges options, status and projected list rows. */
final class CampusClient42 {
    private final Main owner;
    private final Handler main=new Handler(Looper.getMainLooper());
    private final HashMap<Boolean,Job> current=new HashMap<>();

    CampusClient42(Main owner) {this.owner=owner;}
    private void fail(String id,String action,String error){
        owner.campusReply(id,"{\"action\":"+JSONObject.quote(action)+",\"error\":"+JSONObject.quote(error)+",\"parts\":{}}");
    }
    void handle(JSONObject op) throws JSONException{
        String id=op.getString("id"),kind=op.getString("kind"),action=op.getString("action");
        if(id.length()>120||id.isEmpty()||!action.matches("status|sync|rooms|settings|forget|clear|cancel"))return;
        boolean school=kind.matches("exam|schedule|grade|room");
        Job active=current.get(school);
        if(action.equals("cancel")){
            if(active!=null&&active.id.equals(op.optString("targetId")))active.finish("cancel");
            owner.campusReply(id,"{\"action\":\"cancel\",\"parts\":{}}");return;
        }
        if(active!=null){
            if(action.matches("clear|forget") && active.action.matches("sync|rooms"))active.finish("cancel");
            else{fail(id,action,"busy");return;}
        }
        if((!school&&action.equals("rooms"))||(op.optBoolean("silent")&&action.equals("settings"))){
            fail(id,action,"page");return;
        }
        JSONObject request=new JSONObject();
        request.put("id",id).put("action",action).put("silent",op.optBoolean("silent",false))
                .put("noRenew",op.optBoolean("noRenew",false));
        JSONObject options=new JSONObject(),src=op.optJSONObject("options");
        if(src!=null)for(String k:new String[]{"campus","building","date","progress"}){
            String val=src.optString(k,"");if(!val.isEmpty()&&val.length()<=180)options.put(k,val);
        }
        request.put("options",options);
        Job task=new Job(school,id,action,request.toString());
        current.put(school,task);
        try {
            task.bound=owner.bindService(new Intent(owner,school?CampusSession42.School.class:CampusSession42.Study.class),
                    task,Context.BIND_AUTO_CREATE);
            if(!task.bound)task.finish("storage");
            else main.postDelayed(task.timeout,action.matches("clear|forget|status")?14000:op.optBoolean("silent")?150000:350000);
        }catch(Exception e){task.finish("storage");}
    }
    void close(){for(Job j:current.values().toArray(new Job[0]))j.finish("cancel");}
    private final class Job implements ServiceConnection {
        final boolean school;
        final String id,action,body;
        final StringBuilder output=new StringBuilder();
        final Runnable timeout=()->finish("timeout");
        final Messenger reply=new Messenger(new Handler(Looper.getMainLooper(),this::onReceive));
        boolean bound;
        Messenger remote;
        Job(boolean school,String id,String action,String body){this.school=school;this.id=id;this.action=action;this.body=body;}
        void send(int type,String text) throws RemoteException{
            Message m=Message.obtain(null,type);m.replyTo=reply;
            Bundle b=new Bundle();b.putString("payload",text);m.setData(b);remote.send(m);
        }
        @Override public void onServiceConnected(ComponentName name,IBinder binder){
            if(current.get(school)!=this)return;
            remote=new Messenger(binder);
            try{send(CampusSession42.START,body);}catch(Exception e){finish("storage");}
        }
        @Override public void onBindingDied(ComponentName name){finish("storage");}
        @Override public void onNullBinding(ComponentName name){finish("storage");}
        @Override public void onServiceDisconnected(ComponentName name){finish("storage");}
        private void showWindow(int retry){
            if(current.get(school)!=this)return;
            if(owner.isDestroyed()||owner.isFinishing()){finish("cancel");return;}
            if(!owner.hasWindowFocus()){
                // Wait for the settings window to hand focus back. Never
                // launch a verification activity over another application.
                if(retry<15)main.postDelayed(()->showWindow(retry+1),80);
                else finish("login");
                return;
            }
            try{
                Class<?> screen=school?CampusSession42.SchoolWindow.class:CampusSession42.StudyWindow.class;
                owner.startActivity(new Intent(owner,screen).putExtra("request",id));
            }catch(Exception failure){finish("busy");}
        }
        private boolean onReceive(Message m){
            if(current.get(school)!=this)return true;
            try{
                if(m.what==CampusSession42.SHOW){
                    showWindow(0);
                }else if(m.what==CampusSession42.PHASE){
                    String phase=m.getData().getString("payload","");
                    if(phase.matches("home|schedule|exam|grade|room|roomAuth|course|work|cxexam|login|cxtable|progress"))
                        owner.campusReply(id,new JSONObject().put("phase",phase).toString());
                }else if(m.what==CampusSession42.PART){
                    output.append(m.getData().getString("payload",""));
                    if(output.length()>1800000)finish("page");
                }else if(m.what==CampusSession42.END){
                    if(output.length()==0)finish("page");else finish(null);
                }
            }catch(Exception e){finish("storage");}
            return true;
        }
        void finish(String error){
            if(current.get(school)!=this)return;
            current.remove(school);
            main.removeCallbacks(timeout);
            if(error!=null&&remote!=null)try{send(CampusSession42.CANCEL,id);}catch(Exception ignored){}
            if(bound)try{owner.unbindService(this);}catch(Exception ignored){}
            if(error!=null)fail(id,action,error);
            else owner.campusReply(id,output.toString());
        }
    }
}
