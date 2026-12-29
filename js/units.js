// Order of battle. str 1-10 and q (quality) are game ratings, not history.
// [id, name, short, side, nation, str, q, tanks, start area or null, arrival turn, arrival area, 1 if it never leaves, cable that must be approved first]
// Chinese armies (about three divisions each) come in two waves and never on a fixed date.
// The 1st Marine and 7th Infantry Divisions wait for a landing. With none planned by late September they come to Pusan.
(function(g){const UNITS=[
['r1','ROK 1st Division','1','UN','ROK',6,.8,0,'kaesong'],['r7','ROK 7th Division','7','UN','ROK',6,.7,0,'uijongbu'],
['r6','ROK 6th Division','6','UN','ROK',6,.9,0,'chunchon'],['r8','ROK 8th Division','8','UN','ROK',5,.85,0,'kangnung'],
['rc','ROK Capital Division','Cap','UN','ROK',5,.8,0,'seoul'],['r2','ROK 2nd Division','2','UN','ROK',5,.7,0,'taejon'],
['r3','ROK 3rd Division','3','UN','ROK',5,.75,0,'taegu'],['r5','ROK 5th Division','5','UN','ROK',5,.7,0,'kwangju'],
['u24','US 24th Infantry Division','24','UN','US',6,1,0,null,2,'pusan'],['u25','US 25th Infantry Division','25','UN','US',7,1,0,null,3,'pusan'],
['u1c','US 1st Cavalry Division','1C','UN','US',7,1.05,0,null,3,'pohang'],['u2','US 2nd Infantry Division','2','UN','US',8,1.1,1,null,4,'pusan'],
['um','1st Provisional Marine Brigade','MB','UN','US',5,1.4,1,null,4,'pusan'],['u5','US 5th Regimental Combat Team','5R','UN','US',3,1,0,null,4,'masan'],
['b27','British 27th Brigade','27','UN','UK',3,1.2,0,null,5,'pusan'],
['um1','US 1st Marine Division','1M','UN','US',6,1.35,1,null,7,'pusan'],['u7','US 7th Infantry Division','7','UN','US',7,.95,0,null,7,'pusan'],
['u187','US 187th Airborne Regiment','187','UN','US',3,1.2,0,null,8,'seoul'],
['u3','US 3rd Infantry Division','3','UN','US',7,.95,0,null,10,'wonsan',0,'third'],
['c1','Nationalist Chinese 1st Division (What-if)','N1','UN','ROC',6,.8,0,null,9,'pusan',0,'nationalist'],['c2','Nationalist Chinese 2nd Division (What-if)','N2','UN','ROC',6,.8,0,null,9,'pusan',0,'nationalist'],
['tk','Turkish Brigade','TB','UN','TR',4,1.1,0,null,9,'pusan'],['b29','British 29th Brigade','29','UN','UK',4,1.2,1,null,10,'pusan'],['r9','ROK 9th Division','9','UN','ROK',5,.75,0,null,10,'pusan'],
['ca','Canadian 25th Brigade','25C','UN','CA',4,1.2,0,null,22,'pusan'],
['k1','KPA 1st Division','1','KP','KPA',8,1.1,0,'sariwon'],['k6','KPA 6th Division','6','KP','KPA',8,1.2,0,'haeju'],
['k3','KPA 3rd Division','3','KP','KPA',8,1.1,0,'chorwon'],['k4','KPA 4th Division','4','KP','KPA',8,1.15,0,'chorwon'],
['k105','KPA 105th Armored','105','KP','KPA',6,1.35,1,'chorwon'],['k2','KPA 2nd Division','2','KP','KPA',7,1,0,'hwachon'],
['k12','KPA 12th Division','12','KP','KPA',8,1.05,0,'hwachon'],['k5','KPA 5th Division','5','KP','KPA',7,1.1,0,'kansong'],
['k13','KPA 13th Division','13','KP','KPA',7,.95,0,'pyongyang'],['k15','KPA 15th Division','15','KP','KPA',7,.95,0,'kumhwa'],
['k10','KPA 10th Division','10','KP','KPA',7,.85,0,'wonsan'],
['k8','KPA 8th Division','8','KP','KPA',6,.9,0,null,3,'wonsan'],['k7','KPA 7th Division','7','KP','KPA',6,.85,0,null,4,'pyongyang'],
['k9','KPA 9th Division','9','KP','KPA',6,.85,0,null,5,'pyongyang'],
['k18','KPA 18th Division','18','KP','KPA',6,.85,0,null,6,'seoul'],['k25','KPA 25th Brigade','25','KP','KPA',3,1,0,null,7,'chorwon'],
['g1','Inchon garrison (226th Marine Regiment)','226','KP','KPA',2,.8,0,null,4,'inchon',1],['g2','Kunsan garrison','Gar','KP','KPA',2,.8,0,null,4,'kunsan',1],
['k19','KPA 19th Division','19','KP','KPA',5,.65,0,null,7,'sariwon',1],['k27','KPA 27th Division','27','KP','KPA',5,.65,0,null,7,'sariwon',1],
['k43','KPA 43rd Division','43','KP','KPA',5,.65,0,null,7,'haeju',1],['k17','KPA 17th Armored Brigade','17','KP','KPA',4,.85,1,null,7,'pyongyang',1],['g3','Wonsan garrison (945th Regiment)','945','KP','KPA',3,.8,0,null,7,'wonsan',1],
...[38,39,40,42,50,66,20,26,27].map(n=>['x'+n,'Chinese '+n+(n===42?'nd':'th')+' Army',''+n,'KP','CCF',n===50||n===66?7:9,1.6,0,null,0,'kanggye',0,'first']),
...[63,64,65,12,15,60].map(n=>['x'+n,'Chinese '+n+(n===63?'rd':'th')+' Army',''+n,'KP','CCF',9,1.6,0,null,0,'sinuiju',0,'second'])];
if(typeof module!=='undefined')module.exports=UNITS;else g.UNITS=UNITS})(this);
