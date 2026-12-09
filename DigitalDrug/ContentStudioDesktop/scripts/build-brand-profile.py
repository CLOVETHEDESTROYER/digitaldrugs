from pathlib import Path
import numpy as np,cv2,json
tri=np.load('output/brand-projection.npz')['triangles'];lo=tri.min(axis=(0,1));hi=tri.max(axis=(0,1));scale=2972/float(max(hi-lo));pixels=np.rint((tri-lo)*scale+50).astype(np.int32)
mask=np.zeros((3072,3072),np.uint8)
for triangle in pixels:cv2.fillConvexPoly(mask,triangle,255)
mask=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
contours,hierarchy=cv2.findContours(mask,cv2.RETR_TREE,cv2.CHAIN_APPROX_SIMPLE);loops=[]
for i,c in enumerate(contours):
 if abs(cv2.contourArea(c))<64:continue
 pts=cv2.approxPolyDP(c,2.2,True).reshape(-1,2).astype(float)
 if len(pts)<3:continue
 for _ in range(2):
  following=np.roll(pts,-1,axis=0);pts=np.stack((.75*pts+.25*following,.25*pts+.75*following),axis=1).reshape(-1,2)
 pts=cv2.approxPolyDP(pts.astype(np.float32).reshape(-1,1,2),.6,True).reshape(-1,2).astype(float)
 pts=(pts-50)/scale+lo;depth=0;parent=hierarchy[0,i,3]
 while parent!=-1:depth+=1;parent=hierarchy[0,parent,3]
 signed=np.sum(pts[:,0]*np.roll(pts[:,1],-1)-np.roll(pts[:,0],-1)*pts[:,1])
 if (signed>0)!=(depth%2==0):pts=pts[::-1]
 loops.append({'hole':bool(depth%2),'points':np.round(pts,6).tolist()})
Path('resources/Brand/profile.json').write_text(json.dumps({'source':'Projected front silhouette of original website Blender mesh','resolution':3072,'edgeTolerance':2.2/scale,'loops':loops},separators=(',',':')))
print('Profile loops',len(loops),'points',sum(len(l['points'])for l in loops))
