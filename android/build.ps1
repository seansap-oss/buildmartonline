param([switch]$Emulator)
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
if (!$env:JAVA_HOME) {$env:JAVA_HOME="C:/Program Files/Android/Android Studio/jbr"}
if (!$env:ANDROID_HOME) {$env:ANDROID_HOME="$env:LOCALAPPDATA/Android/Sdk"}
$bt="$env:ANDROID_HOME/build-tools/36.0.0"
$lib="$env:ANDROID_HOME/platforms/android-35/android.jar"
$tempDir=Join-Path $env:TEMP ("mb-build-"+[guid]::NewGuid())
$keys=Join-Path $env:LOCALAPPDATA 'ManipurBuildmart/signing'
$output='downloads/ManipurBuildmart.apk'
New-Item -ItemType Directory -Force "$tempDir/res/drawable","$tempDir/classes",$keys,downloads | Out-Null
Copy-Item assets/icon512.png "$tempDir/res/drawable/icon.png"
function Invoke-BuildStep($toolName){
 & $toolName @args
 if ($LASTEXITCODE -ne 0) { throw "$toolName failed" }
}
$manifest=Get-Content android/AndroidManifest.xml -Raw
$source=Get-Content android/MainActivity.java -Raw
if($Emulator){
 $manifest=$manifest.Replace('in.manipur.buildmart','in.manipur.buildmart.preview').Replace('usesCleartextTraffic="false"','usesCleartextTraffic="true"')
 $source=$source.Replace('in.manipur.buildmart','in.manipur.buildmart.preview').Replace('TEST_ORIGIN = ""','TEST_ORIGIN = "http://10.0.2.2:4189"')
 New-Item -ItemType Directory -Force "$env:TEMP/mbcheck" | Out-Null
 $output="$env:TEMP/mbcheck/preview.apk"
}
[IO.File]::WriteAllText("$tempDir/AndroidManifest.xml",$manifest)
[IO.File]::WriteAllText("$tempDir/MainActivity.java",$source)
Invoke-BuildStep "$bt/aapt.exe" package -f -M "$tempDir/AndroidManifest.xml" -S "$tempDir/res" -I $lib -F "$tempDir/raw.apk"
Invoke-BuildStep "$env:JAVA_HOME/bin/javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath "$lib;$bt/core-lambda-stubs.jar" -d "$tempDir/classes" "$tempDir/MainActivity.java"
Invoke-BuildStep "$env:JAVA_HOME/bin/jar.exe" cf "$tempDir/code.jar" -C "$tempDir/classes" .
Invoke-BuildStep "$bt/d8.bat" --lib $lib --min-api 26 --output $tempDir "$tempDir/code.jar"
Push-Location $tempDir
try {Invoke-BuildStep "$bt/aapt.exe" add raw.apk classes.dex} finally {Pop-Location}
Invoke-BuildStep "$bt/zipalign.exe" -f 4 "$tempDir/raw.apk" "$tempDir/app.apk"
if(!(Test-Path "$keys/signing.p12")){
 if(Test-Path "$keys/password.txt"){throw "Restore missing signing key"}
 $bytes=New-Object byte[] 32
 [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
 [IO.File]::WriteAllText("$keys/password.txt",[Convert]::ToBase64String($bytes))
 Invoke-BuildStep "$env:JAVA_HOME/bin/keytool.exe" -genkeypair -keystore "$keys/signing.p12" "-storepass:file" "$keys/password.txt" -alias buildmart -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Manipur Buildmart"
}
Invoke-BuildStep "$bt/apksigner.bat" sign --ks "$keys/signing.p12" --ks-pass "file:$keys/password.txt" --v4-signing-enabled false --out $output "$tempDir/app.apk"
Invoke-BuildStep "$bt/apksigner.bat" verify --print-certs $output
Get-FileHash $output
