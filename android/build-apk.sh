set -euo pipefail
export JAVA_HOME=$HOME/workspace/android-tools/jdk-17.0.21.1+2
export PATH=$JAVA_HOME/bin:$PATH
BT=$HOME/workspace/android-tools/sdk/build-tools/34.0.0
AJAR=$HOME/workspace/android-tools/sdk/platforms/android-34/android.jar
APP=$HOME/workspace/g-premium-store/android
SRC=$APP/src
mkdir -p $SRC/com/hpremium/store $APP/res/mipmap-xxxhdpi $APP/res/values $APP/build/classes $APP/build/dex
# icon from b64
python3 -c "
import base64
data=open('$HOME/workspace/g-premium-store/public/icons/icon-512.png.b64').read()
open('$APP/res/mipmap-xxxhdpi/ic_launcher.png','wb').write(base64.b64decode(data))
"
cat > $APP/AndroidManifest.xml << 'XML'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.hpremium.store">
    <uses-permission android:name="android.permission.INTERNET"/>
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>
    <application android:label="H-Premium Store" android:icon="@mipmap/ic_launcher" android:theme="@android:style/Theme.Material.NoActionBar" android:usesCleartextTraffic="false" android:allowBackup="true">
        <activity android:name=".MainActivity" android:exported="true" android:configChanges="orientation|screenSize|keyboardHidden" android:screenOrientation="portrait">
            <intent-filter>
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
        </activity>
    </application>
</manifest>
XML
cat > $SRC/com/hpremium/store/MainActivity.java << 'JAVA'
package com.hpremium.store;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.*;
import android.widget.*;
import android.graphics.Color;
public class MainActivity extends Activity {
    private WebView web; private ProgressBar bar;
    private static final String HOME = "https://h-premium-store.vercel.app/";
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#020b18"));
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false); s.setBuiltInZoomControls(false);
        s.setUserAgentString(s.getUserAgentString() + " H-Premium-Store-Android/1.0");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        web.setWebChromeClient(new WebChromeClient(){
            public void onProgressChanged(WebView v,int p){ bar.setProgress(p); bar.setVisibility(p<100?View.VISIBLE:View.GONE); }
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params){
                fileCb = cb;
                Intent i = params.createIntent();
                try { startActivityForResult(i, 1001); } catch(Exception e){ fileCb=null; return false; }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){
                String u = r.getUrl().toString();
                if (u.startsWith("https://h-premium-store.vercel.app")) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch(Exception e){}
                return true;
            }
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e){
                if (r.isForMainFrame()) v.loadData("<html><body style='background:#020b18;color:#fff;font-family:sans-serif;text-align:center;padding-top:40%'><h2>H-Premium Store</h2><p>Internet connection စစ်ပြီး ပြန်ကြိုးစားပါ</p><button onclick=\"location.href='"+HOME+"'\" style='padding:12px 28px;font-size:16px;border-radius:24px;border:0;background:#f5c542'>Retry</button></body></html>","text/html","utf-8");
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));
        FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(-1, 8); bp.gravity = 48;
        root.addView(bar, bp);
        setContentView(root);
        if (b != null) web.restoreState(b); else web.loadUrl(HOME);
    }
    private ValueCallback<Uri[]> fileCb;
    @Override protected void onActivityResult(int req,int res,Intent data){
        super.onActivityResult(req,res,data);
        if (req==1001 && fileCb!=null){
            fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res,data));
            fileCb=null;
        }
    }
    @Override public void onBackPressed(){ if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onSaveInstanceState(Bundle o){ super.onSaveInstanceState(o); web.saveState(o); }
}
JAVA
cd $APP
$BT/aapt2 compile --dir res -o build/res.zip
$BT/aapt2 link -o build/app-unsigned.apk -I $AJAR --manifest AndroidManifest.xml build/res.zip --min-sdk-version 24 --target-sdk-version 34 --version-code 1 --version-name 1.0
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath $AJAR -d build/classes $SRC/com/hpremium/store/MainActivity.java 2>&1 | grep -v warning || true
$BT/d8 --lib $AJAR --min-api 24 --output build/dex build/classes/com/hpremium/store/*.class
cd build && zip -q app-unsigned.apk -j dex/classes.dex && cd ..
$BT/zipalign -f 4 build/app-unsigned.apk build/app-aligned.apk
if [ ! -f $APP/hpremium.keystore ]; then
  keytool -genkeypair -keystore $APP/hpremium.keystore -alias hpremium -keyalg RSA -keysize 2048 -validity 10000 -storepass hpremium123 -keypass hpremium123 -dname "CN=H-Premium Store, O=H-Premium, C=MM"
fi
$BT/apksigner sign --ks $APP/hpremium.keystore --ks-pass pass:hpremium123 --key-pass pass:hpremium123 --out $APP/H-Premium-Store.apk build/app-aligned.apk
$BT/apksigner verify --verbose $APP/H-Premium-Store.apk | head -5
ls -la $APP/H-Premium-Store.apk
