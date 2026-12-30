package app.weber.ydx.preview;

import java.net.URI;
import java.util.Locale;

/** Strictly separate the broader portal allow-list from credential destinations. */
final class CampusPolicy42 {
    static boolean trusted(String value, boolean school, boolean renewal) {
        try {
            URI uri=new URI(value);
            if(!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost()==null ||
                uri.getRawUserInfo()!=null || (uri.getPort()!=-1&&uri.getPort()!=443))return false;
            String host=uri.getHost().toLowerCase(Locale.US);
            String path=uri.getRawPath();
            if(renewal) {
                if(!school)return host.equals("passport2.chaoxing.com")&&path.equals("/login");
                return (host.equals("cas.haust.edu.cn") || host.equals("cas-haust-edu-cn-s.haust.edu.cn")) &&
                    path.matches("/(?:cas|authserver)/login(?:;(?i:jsessionid)=[a-zA-Z0-9._-]+)?/?");
            }
            return host.equals("haust.edu.cn") || host.endsWith(".haust.edu.cn") ||
                    (!school&&(host.equals("chaoxing.com") || host.endsWith(".chaoxing.com")));
        }catch(Exception e){ return false; }
    }
    static boolean progressPage(String value){
        try {
            URI uri=new URI(value);
            return value.length()<4096 && "https".equalsIgnoreCase(uri.getScheme()) &&
                "stat2-ans.chaoxing.com".equalsIgnoreCase(uri.getRawAuthority()) &&
                uri.getPort()==-1 && uri.getRawUserInfo()==null && uri.getRawFragment()==null &&
                "/study-data/index".equals(uri.getRawPath());
        }catch(Exception e){return false;}
    }
    static boolean canAttempt(boolean paused,long last,long now) {
        return !paused&&(last==0 || now>=last&&now-last>=900000L);
    }
    private CampusPolicy42(){}
}

