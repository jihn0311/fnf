const mattFrames={"arrowDOWN":[972,4,168,156],"arrowLEFT":[1144,4,156,170],"arrowRIGHT":[1304,4,158,171],"arrowSPACE":[1466,4,168,167],"arrowUP":[1638,4,173,159],"blue":[96,4,178,166],"blue hold end":[4,4,42,80],"blue hold piece":[50,4,42,44],"down confirm":[4,183,262,248],"down press":[782,183,146,136],"green":[278,4,178,166],"green hold end":[4,4,42,80],"green hold piece":[50,4,42,44],"left confirm":[1098,183,227,240],"left press":[1798,183,131,141],"purple":[460,4,163,175],"purple hold end":[4,4,42,80],"purple hold piece":[50,4,42,44],"red":[627,4,163,175],"red hold end":[4,4,42,80],"red hold piece":[50,4,42,44],"right confirm":[150,435,233,248],"right press":[864,435,131,142],"space confirm":[1147,435,255,253],"space press":[1900,435,133,132],"up confirm":[160,692,259,245],"up press":[926,692,143,133],"white":[794,4,174,172],"white hold end":[4,4,42,80],"white hold piece":[50,4,42,44]};

const mattSheet='assets/extra-mods/matt/multi-notes.png';
let mattLaneArt=[];
function prepareMattNotes(k){
 const source=modImages.get(mattSheet);
 const dirs={6:[0,2,3,0,1,3],7:[0,2,3,4,0,1,3],9:[0,1,2,3,4,0,1,2,3]}[k];
 const colors={6:[0,2,3,5,1,6],7:[0,2,3,4,5,1,6],9:[0,1,2,3,4,5,6,7,8]}[k];
 mattLaneArt=dirs.map((dir,i)=>{
  const name=['LEFT','DOWN','UP','RIGHT','SPACE'][dir],note=['purple','blue','green','red','white'][dir];
  const rgb=[[204,68,175],[0,228,255],[64,246,70],[255,66,82],[245,245,255],[255,164,31],[78,132,255],[255,226,40],[175,99,255]][colors[i]];
  function frame(id,tint=true){
   const [x,y,w,h]=mattFrames[id],c=document.createElement('canvas');c.width=w;c.height=h;
   const g=c.getContext('2d');g.drawImage(source,x,y,w,h,0,0,w,h);
   if(tint){
    const img=g.getImageData(0,0,w,h),a=img.data;
    for(let j=0;j<a.length;j+=4){
     const r=a[j]/255,white=a[j+1],b=a[j+2]/255;
     for(let z=0;z<3;z++)a[j+z]=rgb[z]*r+white+(rgb[z]*.25+15)*b;
    }
    g.putImageData(img,0,0);
   }
   return c;
  }
  return {idle:frame('arrow'+name,false),note:frame(note),lit:frame(name.toLowerCase()+' confirm'),bar:frame(note+' hold piece'),end:frame(note+' hold end'),color:'rgb('+rgb.join(',')+')'};
 });
}
function mattHead(i,x,y,size,state){
 const im=mattLaneArt[i][state],s=size*(state==='lit'?2.48:2)/Math.max(im.width,im.height);
 ctx.drawImage(im,x-im.width*s/2,y-im.height*s/2,im.width*s,im.height*s);
}
function mattHold(i,x,y,tail,size){
 const {bar,end}=mattLaneArt[i],length=Math.abs(tail-y),w=size*.56,h=Math.min(length,w*end.height/end.width);
 ctx.save();ctx.translate(x,y);ctx.scale(1,tail<y?-1:1);
 if(length>h)ctx.drawImage(bar,-w/2,0,w,length-h+.5);
 if(h)ctx.drawImage(end,-w/2,length-h,w,h);ctx.restore();
}
