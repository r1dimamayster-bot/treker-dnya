# запускає емулятор у фоні (без вікна-консолі)
$env:ANDROID_SDK_ROOT = 'F:\1127\tools\android-sdk-win'
$env:ANDROID_HOME = 'F:\1127\tools\android-sdk-win'
$emu = 'F:\1127\tools\android-sdk-win\emulator\emulator.exe'
Start-Process -FilePath $emu -ArgumentList '-avd','TrekerTest','-no-snapshot-save','-gpu','auto','-memory','2048'
Write-Host "emulator launching..."
