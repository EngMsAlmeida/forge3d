using System;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
class Host:Form {
 WebView2 view=new WebView2();
 bool test;
 bool verifyInstall;
 bool installing;
 async System.Threading.Tasks.Task InstallPose(CoreWebView2 web){
 if(installing)return;
 installing=true;
 string temp=Path.GetFullPath("app/pose."+Guid.NewGuid().ToString("N")+".tmp");
 try{
 const string url="https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
 using(var client=new System.Net.WebClient()){
 client.DownloadProgressChanged+=(s,e)=>web.PostWebMessageAsString("Pose Landmarker · "+e.ProgressPercentage+"%");
 await client.DownloadFileTaskAsync(new Uri(url),temp);
 }
 using(var sha=System.Security.Cryptography.SHA256.Create())
 using(var input=File.OpenRead(temp)){
 if(BitConverter.ToString(sha.ComputeHash(input)).Replace("-","")!="5134A3AAD27A58B93DA0088D431F366DA362B44E3CCFBE3462B3827A839011B1")
 throw new InvalidDataException("O arquivo recebido difere do modelo esperado.");
 }
 File.Move(temp,"app/pose.task");
 web.PostWebMessageAsString("Modelo instalado. Selecione a referência em Criar.");
 }finally{installing=false;if(File.Exists(temp))File.Delete(temp);}
 }
 const string origin="https://forge.local/";
 [STAThread] static void Main(string[] args){
 Application.EnableVisualStyles();
 Application.Run(new Host{test=args.Length==1 && args[0]=="--test",verifyInstall=args.Length==1&&args[0]=="--verify-install"});
 }
 protected override async void OnLoad(EventArgs e){
 base.OnLoad(e);
 Text="FORGE 3D   |   Character Studio 0.4";
 MinimumSize=new System.Drawing.Size(990,680);
 Width=1380;Height=900;
 if(!test)WindowState=FormWindowState.Maximized;
 Controls.Add(view);view.Dock=DockStyle.Fill;
 Directory.SetCurrentDirectory(AppDomain.CurrentDomain.BaseDirectory);
 try{
 var options=new CoreWebView2EnvironmentOptions("--force-high-performance-gpu");
 var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),test?"Forge3DTest":"Forge3D"),options);
 await view.EnsureCoreWebView2Async(env);
 var w=view.CoreWebView2;
 if(verifyInstall){
 try{
 if(!File.Exists("app/pose.task"))await InstallPose(w);
 Environment.ExitCode=File.Exists("app/pose.task")?0:1;
 }catch(Exception){Environment.ExitCode=1;}
 Close();return;
 }
 var timer=new Timer{Interval=500};
 if(test){
 var log="tests/ram.csv";
 File.WriteAllText(log,"time,sumWorkingSetMiB\n");
 timer.Tick+=(s,a)=>{
 try{
 long bytes=System.Diagnostics.Process.GetCurrentProcess().WorkingSet64;
 foreach(var info in env.GetProcessInfos()){
 try{using(var p=System.Diagnostics.Process.GetProcessById(info.ProcessId))bytes+=p.WorkingSet64;}catch(ArgumentException){}
 }
 File.AppendAllText(log,DateTime.Now.ToString("HH:mm:ss.fff")+","+bytes/1048576+"\n");
 }catch(Exception ex){timer.Stop();File.AppendAllText(log,ex.Message);}
 };
 timer.Start();FormClosed+=(s,a)=>timer.Dispose();
 }
 w.SetVirtualHostNameToFolderMapping("forge.local",Path.GetFullPath("app"),CoreWebView2HostResourceAccessKind.DenyCors);
 w.NavigationStarting+=(s,a)=>{if(!a.Uri.StartsWith(origin))a.Cancel=true;};
 w.NewWindowRequested+=(s,a)=>a.Handled=true;
 w.WebMessageReceived+=async(s,a)=>{
 if(!a.Source.StartsWith(origin))return;
 if(!test){
 try{
 var request=a.TryGetWebMessageAsString().Split(new[]{'|'},3);
 if(request[0]=="installPose"){await InstallPose(w);return;}
 if(request.Length!=3||request[0]!="save")return;
 var name=Path.GetFileName(request[1]);
 var ext=Path.GetExtension(name);
 if(Array.IndexOf(new[]{".forge",".json",".glb",".gltf",".obj",".svg",".dxf",".png"},ext)<0)return;
 await System.Threading.Tasks.Task.Yield(); using(var d=new SaveFileDialog{FileName=name,Filter="FORGE 3D (*"+ext+")|*"+ext,DefaultExt=ext.Substring(1)}){
 if(d.ShowDialog(this)!=DialogResult.OK)return;
 var bytes=Convert.FromBase64String(request[2]);
 string temp=d.FileName+"."+Guid.NewGuid().ToString("N")+".tmp";
 File.WriteAllBytes(temp,bytes);
 if(File.Exists(d.FileName))File.Replace(temp,d.FileName,null);else File.Move(temp,d.FileName);
 w.PostWebMessageAsString("Salvo em "+d.FileName);
 }
 }catch(Exception ex){MessageBox.Show("Falha na operação. "+ex.Message);}
 return;
 }
 try{
 var v=a.TryGetWebMessageAsString().Split(new[]{'|'},2);
 switch(v[0]){
 case "read":w.PostWebMessageAsString(File.ReadAllText("examples/Atlas.forge"));break;
 case "shot":
 if(v[1]=="life"||v[1]=="kidney"||v[1]=="contraction"||v[1]=="layers"||v[1]=="muscle"||v[1]=="bone"||v[1]=="fat"||v[1]=="wear"||v[1]=="organs"||v[1]=="fit"||v[1]=="rig"||v[1]=="body"||v[1]=="paint"||v[1]=="cloth"||v[1]=="depth")
 using(var f=File.Create("tests/"+v[1]+".png"))await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
 break;
 case "forge":File.WriteAllText("examples/Atlas.forge",v[1]);break;
 case "anatomy":File.WriteAllText("examples/Anatomia.forge",v[1]);break;
 case "life":File.WriteAllText("examples/Vida.forge",v[1]);break;
 case "game":File.WriteAllText("examples/Personagem.json",v[1]);break;
 case "stack":File.WriteAllText("examples/Camadas.forge",v[1]);break;
 case "layers":case "person":case "glb":case "ai":case "cloth":case "gear":case "skin":File.WriteAllBytes("examples/"+v[0]+".glb",Convert.FromBase64String(v[1]));break;
 case "done":File.WriteAllText("tests/results.txt",v[1]);Close();break;
 case "error":File.WriteAllText("tests/error.txt",v[1]);Close();break;
 }
 }catch(Exception ex){File.WriteAllText("tests/error.txt",ex.ToString());Close();}
 };
 w.Navigate(origin+"index.html"+(test?"?test":File.Exists("app/pose.task")?"":"?setup"));
 }catch(Exception ex){if(test)File.WriteAllText("tests/error.txt",ex.ToString());else MessageBox.Show("Confira o WebView2 e a pasta app.\n"+ex.Message);Close();}
 }
}
