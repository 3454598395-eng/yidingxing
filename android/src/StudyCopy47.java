package app.weber.ydx.preview;

import android.content.Context;
import android.content.SharedPreferences;
import android.system.Os;
import android.util.Base64;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * A single app-private light archive, outside WebView. Never take a file name
 * or URL from the script. The previous generation survives interrupted writes.
 * The bridge runs on WebView's JavaScript interface thread.
 */
final class StudyCopy47 {
    private static final int LIMIT=32*1024*1024, CHUNK=96*1024;
    private static final Object lock=new Object();
    private final File file, temp;
    private final SharedPreferences flags;
    private FileInputStream reader;
    private FileOutputStream writer;
    private int remaining;
    private static StudyCopy47 owner;

    StudyCopy47(Context app) {
        file = new File(app.getNoBackupFilesDir(),"study47.ydx");
        temp = new File(app.getNoBackupFilesDir(),"study47.pending");
        flags=app.getSharedPreferences("study40",Context.MODE_PRIVATE);
        synchronized (lock) {
            if(owner!=null)owner.close();
            owner=this;
            temp.delete();
        }
    }

    private void cancel() {
        if(writer!=null) {
            try { writer.close(); } catch(IOException ignored) {}
            writer=null;
            temp.delete();
        }
        if(reader!=null) {
            try { reader.close(); } catch(IOException ignored) {}
            reader=null;
        }
        remaining=0;
    }

    void close() {
        synchronized (lock) {
            if(owner==this){ cancel();owner=null; }
        }
    }

    String call(String action,String value) {
        synchronized (lock) {
            if(owner!=this || action==null || value==null)return "error";
            try {
                boolean off=flags.getBoolean("noStudyCopy47",false);
                switch(action) {
                    case "status": return off?"off":Long.toString(file.isFile()?file.lastModified():0);
                    case "cancel": cancel();return "ok";
                    case "enable":
                        return flags.edit().putBoolean("noStudyCopy47",false).commit()?"ok":"error";
                    case "disable":
                    case "clear":
                        cancel();
                        if((temp.exists()&&!temp.delete()) || (file.exists()&&!file.delete()))return "error";
                        if("disable".equals(action)&&!flags.edit().putBoolean("noStudyCopy47",true).commit())return "error";
                        return "ok";
                }
                if(off)return "error";
                switch(action) {
                    case "begin":
                        cancel();
                        int size=Integer.parseInt(value);
                        if(size<8||size>LIMIT)return "error";
                        writer=new FileOutputStream(temp);
                        remaining=size;
                        return "ok";
                    case "append":
                        if(writer==null||value.length()>CHUNK*4/3)throw new IOException();
                        byte[] bytes=Base64.decode(value,Base64.NO_WRAP);
                        if(bytes.length<1||bytes.length>remaining)throw new IOException();
                        writer.write(bytes);remaining-=bytes.length;
                        return "ok";
                    case "finish":
                        if(writer==null||remaining!=0)throw new IOException();
                        writer.getFD().sync();
                        writer.close();
                        Os.rename(temp.getAbsolutePath(),file.getAbsolutePath());
                        writer=null;
                        flags.edit().putBoolean("present",true).apply();
                        return "ok";
                    case "open":
                        cancel();
                        long total=file.length();
                        if(total<8||total>LIMIT)return "error";
                        reader=new FileInputStream(file);remaining=(int)total;
                        return Integer.toString(remaining);
                    case "next":
                        if(reader==null||remaining<=0)throw new IOException();
                        byte[] block=new byte[Math.min(remaining,CHUNK)];
                        for(int n=0;n<block.length;){
                            int count=reader.read(block,n,block.length-n);
                            if(count<=0)throw new IOException();
                            n+=count;
                        }
                        remaining-=block.length;
                        if(remaining==0)cancel();
                        return Base64.encodeToString(block,Base64.NO_WRAP);
                    default:return "error";
                }
            } catch(Exception ex) {
                cancel();
                return "error";
            }
        }
    }
}
