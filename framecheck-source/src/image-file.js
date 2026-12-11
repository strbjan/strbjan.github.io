import {localSafety} from "./pixels.js";

export const FILE_LIMIT=20*1024*1024;
const SOURCE_PIXELS=48_000_000;
const SOURCE_EDGE=12_000;
const bad=()=>Error("Choose a valid PNG, JPEG or WebP image.");
const tooLarge=()=>Error("This image is too large: maximum 12,000 px per edge and 48 megapixels.");

function exifOrientation(v,start,end){
  // TIFF metadata may be omitted or malformed; default to the encoded orientation.
  if(end-start<8)return 1;
  const order=v.getUint16(start),le=order===0x4949;
  if((!le&&order!==0x4d4d)||v.getUint16(start+2,le)!==42)return 1;
  const directory=start+v.getUint32(start+4,le);
  if(directory<start+8||directory+2>end)return 1;
  const count=v.getUint16(directory,le);
  if(directory+2+12*count>end)return 1;
  for(let i=directory+2;i<directory+2+12*count;i+=12){
    if(v.getUint16(i,le)===0x0112&&v.getUint16(i+2,le)===3&&v.getUint32(i+4,le)===1)return v.getUint16(i+8,le);
  }
  return 1;
}

export function readImageHeader(bytes,type){
  const v=new DataView(bytes),n=v.byteLength;
  const str=(i,s)=>i+s.length<=n&&[...s].every((x,j)=>v.getUint8(i+j)===x.charCodeAt(0));
  let w,h,orientation=1;
  const setDimensions=(width,height)=>{
    if(!width||!height||(w&&(w!==width||h!==height)))throw bad();
    if(width>SOURCE_EDGE||height>SOURCE_EDGE||width*height>SOURCE_PIXELS)throw tooLarge();
    w=width;h=height;
  };
  if(type==="image/png"&&n>=33&&v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&v.getUint32(8)===13&&str(12,"IHDR")){
    setDimensions(v.getUint32(16),v.getUint32(20));
    for(let i=33;i+12<=n;){
      const size=v.getUint32(i),end=i+8+size;
      if(end+4>n||str(i+4,"IDAT"))break;
      if(str(i+4,"eXIf"))orientation=exifOrientation(v,i+8,end);
      i=end+4;
    }
  }else if(type==="image/jpeg"&&n>=4&&v.getUint16(0)===0xffd8){
    for(let i=2;i<n;){
      if(v.getUint8(i++)!==0xff)break;
      while(i<n&&v.getUint8(i)===0xff)i++;
      if(i+3>n)break;
      const marker=v.getUint8(i++);
      if(marker===0xda||marker===0xd9)break;
      const size=v.getUint16(i),end=i+size;
      if(size<2||end>n)break;
      const isSof=marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker);
      if(isSof&&size>=8)setDimensions(v.getUint16(i+5),v.getUint16(i+3));
      if(marker===0xe1&&size>=8&&str(i+2,"Exif\0\0"))orientation=exifOrientation(v,i+8,end);
      i=end;
    }
  }else if(type==="image/webp"&&n>=20&&str(0,"RIFF")&&str(8,"WEBP")){
    const endRiff=Math.min(n,v.getUint32(4,true)+8);
    for(let i=12;i+8<=endRiff;){
      const size=v.getUint32(i+4,true),s=i+8,e=s+size;
      if(e>endRiff)break;
      if(str(i,"VP8X")&&size>=10){
        setDimensions(1+v.getUint16(s+4,true)+(v.getUint8(s+6)<<16),1+v.getUint16(s+7,true)+(v.getUint8(s+9)<<16));
      }else if(str(i,"VP8 ")&&size>=10&&v.getUint8(s+3)===0x9d&&v.getUint16(s+4)===0x012a){
        setDimensions(v.getUint16(s+6,true)&0x3fff,v.getUint16(s+8,true)&0x3fff);
      }else if(str(i,"VP8L")&&size>=5&&v.getUint8(s)===0x2f){
        const bits=v.getUint32(s+1,true);
        setDimensions((bits&0x3fff)+1,((bits>>>14)&0x3fff)+1);
      }else if(str(i,"EXIF")){
        orientation=exifOrientation(v,str(s,"Exif\0\0")?s+6:s,e);
      }
      i=e+(size%2);
    }
  }
  if(!w||!h)throw bad();
  return orientation>=5&&orientation<=8?{width:h,height:w}:{width:w,height:h};
}

export function processingSize(width,height){
  if(localSafety(width,height))return {width,height};
  const scale=Math.min(5000/width,5000/height,Math.sqrt(8_000_000/(width*height)));
  return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};
}

export async function inspectImage(file){
  if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type))throw bad();
  if(file.size>FILE_LIMIT)throw Error("Choose an image up to 20 MiB.");
  return readImageHeader(await file.arrayBuffer(),file.type);
}

export async function decodeImage(file,original){
  const target=processingSize(original.width,original.height);
  const reduced=target.width!==original.width||target.height!==original.height;
  let bitmap;
  try{
    if(!reduced){
      bitmap=await createImageBitmap(file);
      if(!localSafety(bitmap.width,bitmap.height))throw tooLarge();
      return {bitmap,original:{width:bitmap.width,height:bitmap.height},reduced:false};
    }
    try{
      bitmap=await createImageBitmap(file,{resizeWidth:target.width,resizeHeight:target.height,resizeQuality:"high"});
      if(bitmap.width===target.width&&bitmap.height===target.height)return {bitmap,original,reduced};
      bitmap.close();bitmap=null; // An engine may ignore bitmap resizing.
    }catch{bitmap=null;}
    // Header inspection caps this fallback to one validated 48 MP bitmap at a time.
    bitmap=await createImageBitmap(file);
    const decoded={width:bitmap.width,height:bitmap.height};
    if(decoded.width>SOURCE_EDGE||decoded.height>SOURCE_EDGE||decoded.width*decoded.height>SOURCE_PIXELS)throw tooLarge();
    const fit=processingSize(decoded.width,decoded.height);
    const canvas=document.createElement("canvas");canvas.width=fit.width;canvas.height=fit.height;
    const ctx=canvas.getContext("2d");ctx.imageSmoothingQuality="high";
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close();bitmap=null;
    return {bitmap:await createImageBitmap(canvas),original:decoded,reduced:true};
  }catch(err){
    bitmap?.close();
    throw err instanceof DOMException?bad():err;
  }
}
