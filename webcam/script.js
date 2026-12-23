// Camera — Nokia 5120 style monochrome webcam, original performance
(function(){
var cv=document.getElementById('game'),ctx=cv.getContext('2d');
var video=document.createElement('video');video.playsInline=true;video.muted=true;
var state='menu',manualPage=0,menuRow=0,stream=null,photo=null,msg='',contrast=1,bright=0,mode=0; // mode 0 dither,1 threshold
var rows=['Ligar camera','Tirar foto','Contraste','Brilho','Modo','Salvar foto','Manual'];
function bg(){return '#c7d6a4';}function fg(){return '#1a2410';}
function startCam(){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg='Sem camera';return;}
 navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:320},height:{ideal:240}},audio:false})
 .then(function(s){stream=s;video.srcObject=s;video.play();state='view';msg='';})
 .catch(function(){msg='Permissao negada';});
}
function snap(){
 var c=document.createElement('canvas');c.width=96;c.height=65;
 c.getContext('2d').drawImage(cv,0,0);photo=c;msg='Foto tirada!';
}
function save(){
 if(!photo)snap();
 var a=document.createElement('a');a.download='foto-5120.png';a.href=photo.toDataURL('image/png');a.click();
 msg='Foto salva';
}
document.addEventListener('keydown',function(e){
 var k=e.key;
 if(state==='manual'){if(k==='8'||k==='6')manualPage=(manualPage+1)%3;else if(k==='2'||k==='4')manualPage=(manualPage+2)%3;else if(k==='Enter'||k==='0'||k==='5')state='menu';return;}
 if(state==='menu'){
   if(k==='2')menuRow=(menuRow+rows.length-1)%rows.length;
   if(k==='8')menuRow=(menuRow+1)%rows.length;
   if(k==='4'||k==='6'){var d=k==='6'?1:-1;
     if(menuRow===2)contrast=Math.max(0.5,Math.min(2,contrast+d*0.1));
     if(menuRow===3)bright=Math.max(-60,Math.min(60,bright+d*10));
     if(menuRow===4)mode=mode?0:1;}
   if(k==='Enter'||k==='5'){
     if(menuRow===0)startCam();
     else if(menuRow===1){if(stream){state='view';snap();}else startCam();}
     else if(menuRow===5)save();
     else if(menuRow===6)state='manual';}
 }else{
   if(k==='Enter'||k==='5')snap();
   if(k==='0'){state='menu';}
   if(k==='9')save();
   if(k==='2')contrast=Math.min(2,contrast+0.1);
   if(k==='8')contrast=Math.max(0.5,contrast-0.1);
 }
});
var bayer=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
function draw(){
 ctx.fillStyle=bg();ctx.fillRect(0,0,96,65);
 if(state==='view'&&video.readyState>=2){
   ctx.drawImage(video,0,0,96,65);
   var img=ctx.getImageData(0,0,96,65),d=img.data;
   // grayscale + gamma + local contrast for visibility at same resolution
   var gray=new Float32Array(96*65);
   for(var gi=0;gi<96*65;gi++){
     var g0=d[gi*4]*0.299+d[gi*4+1]*0.587+d[gi*4+2]*0.114;
     g0=Math.pow(g0/255,0.75)*255; // gamma lift shadows
     gray[gi]=(g0-128)*contrast+128+bright;
   }
   // unsharp mask
   var sharp=new Float32Array(gray);
   for(var sy=1;sy<64;sy++)for(var sx=1;sx<95;sx++){
     var si=sy*96+sx;
     var blur=(gray[si-96]+gray[si+96]+gray[si-1]+gray[si+1])/4;
     sharp[si]=gray[si]+(gray[si]-blur)*0.9;
   }
   // Floyd-Steinberg error diffusion: far more visible than Bayer
   for(var y=0;y<65;y++)for(var x=0;x<96;x++){
     var idx=y*96+x,oldV=sharp[idx];
     var on=mode?(oldV>128):(oldV>128);
     var newV=on?255:0,err=oldV-newV;
     if(!mode){
       if(x<95)sharp[idx+1]+=err*7/16;
       if(y<64){if(x>0)sharp[idx+95]+=err*3/16;sharp[idx+96]+=err*5/16;if(x<95)sharp[idx+97]+=err*1/16;}
     }
     var i=idx*4;
     d[i]=on?199:26;d[i+1]=on?214:36;d[i+2]=on?164:16;d[i+3]=255;
   }
   ctx.putImageData(img,0,0);
   ctx.fillStyle=fg();ctx.font='bold 7px monospace';ctx.textAlign='left';
   ctx.fillText('WEBCAM',2,8);
   ctx.fillText('OK foto  9 salvar',2,63);
   ctx.textAlign='right';ctx.fillText('0 menu',94,63);ctx.textAlign='left';
   if(msg)ctx.fillText(msg,2,16);
 }else if(state==='manual'){
   ctx.fillStyle=fg();ctx.fillRect(0,0,96,10);
   ctx.fillStyle=bg();ctx.font='bold 8px monospace';ctx.textAlign='left';ctx.fillText('Manual',3,8);
   ctx.fillStyle=fg();ctx.font='bold 8px monospace';
   var pages=[
     ['2/8  navegar','4/6  ajustar','OK   selecionar','OK/5 tirar foto'],
     ['9    salvar PNG','0    voltar menu','Contraste e','Brilho: 4/6'],
     ['Dither: imagem','mais visivel','Limiar: preto e','branco puro']];
   var pg=pages[manualPage%3];
   ctx.font='bold 8px monospace';
   for(var li=0;li<pg.length;li++)ctx.fillText(pg[li],3,20+li*9);
   ctx.font='bold 7px monospace';ctx.fillText('Pagina '+(manualPage%3+1)+'/3',3,56);
   ctx.font='bold 7px monospace';ctx.fillText('8 prox  OK voltar',2,63);
 }else{
   ctx.fillStyle=fg();ctx.fillRect(0,0,96,10);
   ctx.fillStyle=bg();ctx.font='bold 8px monospace';ctx.textAlign='left';
   ctx.fillText('Webcam',3,8);ctx.textAlign='right';ctx.fillText((menuRow+1)+'/7',93,8);ctx.textAlign='left';
   ctx.fillStyle=fg();ctx.font='bold 8px monospace';
   var vals=['','',' '+contrast.toFixed(1),' '+bright,mode?' Limiar':' Dither','',''];
   for(var i=0;i<7;i++){
     if(i===menuRow){ctx.fillRect(0,11+i*6,90,6);ctx.fillStyle=bg();}
     ctx.fillText((i+1)+'. '+rows[i]+vals[i],3,16+i*6);ctx.fillStyle=fg();
   }
   ctx.fillRect(0,55,96,1);ctx.font='bold 7px monospace';
   ctx.fillText(msg||'Selecionar',2,63);
   ctx.textAlign='right';ctx.fillText('Voltar',94,63);ctx.textAlign='left';
 }
}
setInterval(draw,100); // ~10 fps, original 5120 performance
})();
