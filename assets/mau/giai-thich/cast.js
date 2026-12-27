// Mẫu để thử ánh mắt, bóng và tiếp xúc. Thay dàn vai theo tập.
window.CAST={
  an:{name:'An',build:'normal',body:{color:'#287881',dark:'#163851'},shoes:'#853f31',
    clothes(ctx,D,x,y,w,h){
      ctx.strokeStyle='#d2caa6';ctx.lineWidth=.022*D;
      ctx.beginPath();ctx.moveTo(-w*.28,y+.12*D);ctx.lineTo(0,y+.39*D);
      ctx.lineTo(w*.28,y+.12*D);ctx.stroke();
      ctx.fillStyle='#175666';ctx.fillRect(.061*D,y+h*.52,w*.23,h*.17);
      ctx.fillStyle='#ffad46';ctx.fillRect(.061*D,y+h*.52,w*.23,.02*D);
    },
    hairBackView(ctx,D,K,hp){
      const tint=ctx.createLinearGradient(0,-D*.29,0,D*.49);
      tint.addColorStop(0,'#312330');tint.addColorStop(1,'#201828');
      ctx.fillStyle=tint;ctx.fill(hp.path());
    },
    hairTop(ctx,D){
      ctx.fillStyle='#312330';ctx.beginPath();
      ctx.moveTo(-.5*D,0);ctx.quadraticCurveTo(-.56*D,-.73*D,.09*D,-.52*D);
      ctx.quadraticCurveTo(.5*D,-.54*D,.51*D,-.07*D);
      ctx.lineTo(.18*D,-.34*D);ctx.lineTo(.09*D,-.23*D);ctx.lineTo(-.24*D,-.32*D);
      ctx.closePath();ctx.fill();
    }}
};
