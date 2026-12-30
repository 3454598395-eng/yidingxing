package app.weber.ydx.preview;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONArray;

/**
 * One vault per official service, accessed solely from its private process.
 * A renewal is durably marked paused before the only attempt. A successful
 * authenticated landing, including manual verification, re-arms it.
 */
final class LoginVault42 {
    private final SharedPreferences vault;
    private final String alias;

    LoginVault42(Context context,boolean school) {
        alias="app.weber.ydx.preview.renew42."+(school?"school":"study");
        vault=context.getSharedPreferences(alias,Context.MODE_PRIVATE);
    }
    private KeyStore store() throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        return ks;
    }
    private SecretKey secret(boolean create) throws Exception {
        KeyStore ks=store();
        if(ks.containsAlias(alias))return (SecretKey)ks.getKey(alias,null);
        if(!create)throw new IllegalStateException();
        KeyGenerator generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(alias,
                KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256).setUnlockedDeviceRequired(true).build());
        return generator.generateKey();
    }
    boolean saved(){return vault.contains("box")&&vault.contains("iv");}
    boolean paused(){return saved()&&vault.getBoolean("paused",true);}
    boolean allowed(){return saved()&&CampusPolicy42.canAttempt(paused(),vault.getLong("last",0),System.currentTimeMillis());}
    boolean save(String account,String password){
        byte[] bytes=null;
        try{
            bytes=new JSONArray().put(account).put(password).toString().getBytes(StandardCharsets.UTF_8);
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE,secret(true));
            String box=Base64.encodeToString(cipher.doFinal(bytes),Base64.NO_WRAP);
            return vault.edit().clear().putString("iv",Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP))
                .putString("box",box).putBoolean("paused",false).commit();
        } catch(Exception e){return false;}
        finally{if(bytes!=null)Arrays.fill(bytes,(byte)0);}
    }
    JSONArray reserve() throws Exception {
        if(!allowed())throw new IllegalStateException();
        if(!vault.edit().putBoolean("paused",true).putLong("last",System.currentTimeMillis()).commit())
            throw new IllegalStateException();
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE,secret(false),new GCMParameterSpec(128,
            Base64.decode(vault.getString("iv",""),Base64.NO_WRAP)));
        byte[] bytes=cipher.doFinal(Base64.decode(vault.getString("box",""),Base64.NO_WRAP));
        try{return new JSONArray(new String(bytes,StandardCharsets.UTF_8));}
        finally{Arrays.fill(bytes,(byte)0);}
    }
    void renewed(){if(saved())vault.edit().putBoolean("paused",false).commit();}
    boolean erase(){
        boolean removed=vault.edit().clear().commit();
        try{
            KeyStore ks=store();if(ks.containsAlias(alias))ks.deleteEntry(alias);
            return removed;
        }catch(Exception e){return false;}
    }
}
