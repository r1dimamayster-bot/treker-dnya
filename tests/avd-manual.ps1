$avdHome = "$env:USERPROFILE\.android\avd"
$avdDir = "$avdHome\TrekerTest.avd"
New-Item -ItemType Directory -Force -Path $avdDir | Out-Null

$ini = @"
avd.ini.encoding=UTF-8
path=$avdDir
path.rel=avd\TrekerTest.avd
target=android-35
"@
Set-Content "$avdHome\TrekerTest.ini" $ini -Encoding ASCII

$config = @"
AvdId=TrekerTest
avd.ini.displayname=TrekerTest
avd.ini.encoding=UTF-8
disk.dataPartition.size=6G
fastboot.forceColdBoot=no
hw.accelerometer=yes
hw.arc=false
hw.audioInput=yes
hw.battery=yes
hw.camera.back=virtualscene
hw.camera.front=emulated
hw.cpu.arch=x86_64
hw.cpu.ncore=4
hw.dPad=no
hw.device.manufacturer=Google
hw.device.name=pixel_6
hw.gps=yes
hw.gpu.enabled=yes
hw.gpu.mode=auto
hw.keyboard=yes
hw.lcd.density=420
hw.lcd.height=2400
hw.lcd.width=1080
hw.mainKeys=no
hw.ramSize=2048
hw.sdCard=yes
hw.sensors.orientation=yes
hw.sensors.proximity=yes
hw.trackBall=no
image.sysdir.1=system-images\android-35\google_apis\x86_64\
runtime.network.latency=none
runtime.network.speed=full
showDeviceFrame=no
skin.dynamic=yes
tag.display=Google APIs
tag.id=google_apis
target=android-35
vm.heapSize=256
"@
Set-Content "$avdDir\config.ini" $config -Encoding ASCII
Write-Host "AVD created at $avdDir"
Get-ChildItem $avdDir | Select-Object -ExpandProperty Name
