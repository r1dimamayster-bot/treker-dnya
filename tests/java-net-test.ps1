$src = @'
import java.net.URL;
import java.net.HttpURLConnection;
public class NetTest {
  public static void main(String[] a) {
    try {
      HttpURLConnection c = (HttpURLConnection) new URL("https://services.gradle.org/versions/current").openConnection();
      c.setConnectTimeout(8000); c.setReadTimeout(8000);
      System.out.println("java net ok: " + c.getResponseCode());
    } catch (Exception e) { System.out.println("java net ERR: " + e.getClass().getSimpleName() + " " + e.getMessage()); }
  }
}
'@
$dir = "$env:TEMP\nettest"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Set-Content "$dir\NetTest.java" $src -Encoding ASCII
& 'F:\1127\tools\jdk-17\bin\javac.exe' "$dir\NetTest.java"
if (Test-Path "$dir\NetTest.class") {
  & 'F:\1127\tools\jdk-17\bin\java.exe' -cp $dir NetTest
}
