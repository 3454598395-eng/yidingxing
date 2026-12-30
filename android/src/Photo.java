package app.weber.ydx.preview;

import android.content.*;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Only the camera granted this exact URI may write the pending photo. */
public final class Photo extends ContentProvider {
    private static final String HOST="app.weber.ydx.preview.capture";
    static Uri fresh(Context c) {
        String id=java.util.UUID.randomUUID()+".jpg";
        c.getSharedPreferences("capture",0).edit().putString("pending",id).commit();
        return new Uri.Builder().scheme("content").authority(HOST).appendPath(id).build();
    }
    static void clear(Context c) {
        String file=c.getSharedPreferences("capture",0).getString("pending","");
        if(file.matches("[0-9a-f-]{36}\\.jpg")){
            c.revokeUriPermission(Uri.parse("content://"+HOST+"/"+file),Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            new File(c.getCacheDir(),file).delete();
        }
        c.getSharedPreferences("capture",0).edit().remove("pending").commit();
    }
    private File file(Uri u) {
        String name=getContext().getSharedPreferences("capture",0).getString("pending","");
        if(!name.matches("[0-9a-f-]{36}\\.jpg")||!("content://"+HOST+"/"+name).equals(u.toString()))throw new SecurityException();
        return new File(getContext().getCacheDir(),name);
    }
    public boolean onCreate(){return true;}
    public String getType(Uri u){file(u);return "image/jpeg";}
    public ParcelFileDescriptor openFile(Uri u,String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(file(u),ParcelFileDescriptor.parseMode(mode));
    }
    public Cursor query(Uri u,String[] cols,String s,String[] args,String order){
        File f=file(u);
        if(cols==null)cols=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor cursor=new MatrixCursor(cols);
        MatrixCursor.RowBuilder row=cursor.newRow();
        for(String key:cols)row.add(OpenableColumns.DISPLAY_NAME.equals(key)?"photo.jpg":OpenableColumns.SIZE.equals(key)?f.length():null);
        return cursor;
    }
    public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
    public int update(Uri u,ContentValues v,String s,String[] args){return 0;}
    public int delete(Uri u,String s,String[] args){return 0;}
}
