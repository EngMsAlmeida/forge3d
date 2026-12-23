$ErrorActionPreference='Stop'
if (!(Test-Path w/LICENSE.txt)){
 Invoke-WebRequest https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3351.48/microsoft.web.webview2.1.0.3351.48.nupkg -OutFile w.zip
 Expand-Archive w.zip w
}
Copy-Item w/lib/net462/*Core.dll,w/lib/net462/*WinForms.dll,w/runtimes/win-x64/native/WebView2Loader.dll .
Copy-Item w/LICENSE.txt docs/WebView2.txt
Copy-Item w/NOTICE.txt docs/WebView2-NOTICE.txt
Copy-Item node_modules/three/LICENSE docs/Three.txt
Copy-Item node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm,node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs,node_modules/onnxruntime-web/dist/ort.wasm.min.js app
node_modules\.bin\esbuild.cmd src/main.js --loader:.obj=text --bundle --minify --outfile=app/index.js
if($LASTEXITCODE){throw "JS"}
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /out:FORGE3D.exe /r:Microsoft.Web.WebView2.Core.dll /r:Microsoft.Web.WebView2.WinForms.dll /codepage:65001 src\Host.cs
if($LASTEXITCODE){throw "C#"}


