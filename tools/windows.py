from pathlib import Path
import subprocess,zipfile,shutil
d=Path('Windows-x64')
d.mkdir(exist_ok=True)
with zipfile.ZipFile('work/webview.zip') as z:
 for n in ['lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll','NOTICE.txt','LICENSE.txt']:
  (d/Path(n).name).write_bytes(z.read(n))
shutil.copyfile('Race-Night-Offline.html',d/'Game.html')
subprocess.run([r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe','/nologo','/platform:x64','/target:winexe','/optimize+','/out:'+str(d/'RaceNight.exe'),'/r:'+str(d/'Microsoft.Web.WebView2.Core.dll'),'/r:'+str(d/'Microsoft.Web.WebView2.WinForms.dll'),str(Path('platform/RaceNight.cs'))],check=True)
with zipfile.ZipFile('Race-Night-Windows.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in d.iterdir():z.write(p,p.name)
with zipfile.ZipFile('Race-Night-Windows.zip') as z:
 assert z.testzip() is None and z.read('RaceNight.exe')[:2]==b'MZ'
 print('Windows x64',z.namelist())

