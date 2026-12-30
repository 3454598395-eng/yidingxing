package app.weber.ydx.preview;

import android.app.*;
import android.content.*;
import android.os.Build;
import android.content.pm.PackageManager;

/** A local reminder survives WebView suspension. No service or network. */
public final class FocusAlarm extends BroadcastReceiver {
    private static final int ID=4727;
    private static final String NOW="focus-now-v1", DONE="focus-done-v1";
    static boolean allowed(Context c) {
        return Build.VERSION.SDK_INT<33 || c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED;
    }
    private static PendingIntent alarm(Context c,long end) {
        Intent it=new Intent(c,FocusAlarm.class).putExtra("due",end);
        return PendingIntent.getBroadcast(c,ID,it,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static Notification.Builder base(Context c,boolean done){
        PendingIntent pi=PendingIntent.getActivity(c,0,new Intent(c,Main.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(c,done?DONE:NOW).setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
          .setContentIntent(pi).setCategory(Notification.CATEGORY_REMINDER)
          .setVisibility(Notification.VISIBILITY_PRIVATE).setColor(0xff397957);
    }
    static void update(Context c,long end){
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        AlarmManager am=c.getSystemService(AlarmManager.class);
        am.cancel(alarm(c,0));nm.cancel(ID);
        c.getSharedPreferences("focus-clock",0).edit().putLong("due",end).apply();
        long ms=end-System.currentTimeMillis();
        if(ms<1||ms>10801000||!allowed(c))return;
        nm.createNotificationChannel(new NotificationChannel(NOW,"专注计时",NotificationManager.IMPORTANCE_LOW));
        nm.createNotificationChannel(new NotificationChannel(DONE,"专注到时",NotificationManager.IMPORTANCE_DEFAULT));
        try {
            nm.notify(ID,base(c,false).setContentTitle("杏林 · 正在专注")
                .setContentText("点按返回医定行").setWhen(end).setUsesChronometer(true)
                .setChronometerCountDown(true).setOngoing(true).setTimeoutAfter(ms).build());
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,end,alarm(c,end));
        }catch(SecurityException ex){nm.cancel(ID);}
    }
    @Override public void onReceive(Context c,Intent intent){
        long due=intent.getLongExtra("due",0);
        SharedPreferences sp=c.getSharedPreferences("focus-clock",0);
        if(due<=0||due!=sp.getLong("due",-1)||!allowed(c))return;
        sp.edit().remove("due").apply();
        if(System.currentTimeMillis()-due>30*60000)return;
        try{c.getSystemService(NotificationManager.class).notify(ID+1,base(c,true)
          .setContentTitle("杏林 · 专注时间到").setContentText("回到医定行，查看这次的学习记录。").setAutoCancel(true).build());
        }catch(SecurityException ignored){}
    }
}
