MWResult mwEvaluate(float v_biome,float mwFoot){
 float v_aged;
 float v_arm;
 float v_b;
 float v_band;
 float v_bed;
 float v_body;
 vec3 v_brass;
 vec3 v_chip;
 vec3 v_col;
 float v_core;
 float v_cr;
 float v_d;
 float v_damp;
 float v_deep;
 float v_depth;
 float v_emit;
 float v_f;
 float v_flag;
 float v_flank;
 float v_frame;
 float v_frost;
 float v_g;
 float v_graininess;
 float v_grooves;
 float v_h;
 vec3 v_high;
 float v_inset;
 float v_lac;
 float v_leg;
 vec3 v_low;
 float v_m;
 float v_metal;
 float v_moss;
 float v_nx;
 float v_ny;
 float v_nz;
 float v_occ;
 float v_palm;
 float v_pebbles;
 float v_quartz;
 float v_rough;
 float v_seam_width;
 float v_vein;
 float v_wear;
 float v_wide;
 float v_x;
 float v_xgap;
 float v_y;
 float v_z;
 v_x=mwP.x;
 v_y=mwP.y;
 v_z=mwP.z;
 v_nx=mwN.x;
 v_ny=mwN.y;
 v_nz=mwN.z;
 v_occ=mwC.x;
 v_cr=mwC.y;
 v_wide=mwC.z;
 v_core=mwMask.x;
 v_palm=mwMask.y;
 v_arm=mwMask.z;
 v_leg=mwMask.w;
 mwGrain(mwP,mwFoot,v_b,v_m,v_f,v_g,v_h,v_d);
 v_body=((((((0.345*v_b)+(0.18*v_m))+(0.12*v_f))+(0.067*v_g))+(0.06*v_h))+(0.064*v_d));
 v_wear=mwRamp(0.17,0.72,(((((0.43*v_wide)+(0.66*v_cr))+(0.22*v_g))+(0.18*v_h))+(0.11*v_d)));
 v_grooves=mwRamp(0.025,(-0.61),((0.42*v_wide)+(0.58*v_cr)));
 v_bed=(31.0*(((((((v_y+(0.15*v_x))-(0.14*v_z))+(0.015*v_b))+(0.007*v_m))+(0.0029*v_f))+(0.0012*v_g))+(0.00061*v_h)));
 v_quartz=(mwRamp(0.912,0.995,sin(((2.13*v_bed)+(0.059*v_g))))*(0.4+(0.6*mwRamp((-0.35),0.35,(v_f+(0.56*v_g))))));
 v_band=((sin((v_bed*1.72))+(0.4*sin(((v_bed*3.0)+(0.3*v_g)))))+(0.29*sin(((v_bed*8.4)+(0.43*v_h)))));
 v_graininess=((((0.24*v_h)+(0.19*v_d))+(0.174*v_g))+(0.105*v_f));
 v_pebbles=mwRamp(0.58,0.75,((v_graininess+(0.14*v_f))+(0.12*v_g)));
 if(v_biome==0.0){
  v_low=vec3(54.0,38.0,33.0);
  v_high=vec3(147.0,102.0,75.0);
  v_chip=vec3(211.0,151.0,92.0);
 }else{
  if(v_biome==1.0){
   v_low=vec3(51.0,45.0,36.0);
   v_high=vec3(125.0,105.0,78.0);
   v_chip=vec3(204.0,153.0,88.0);
  }else{
   v_low=vec3(39.0,48.0,59.0);
   v_high=vec3(110.0,130.0,141.0);
   v_chip=vec3(196.0,210.0,209.0);
  }
 }
 v_lac=(((((((((v_y+(0.17*v_z))+(0.086*v_x))+(0.017*v_b))+(0.0059*v_m))+(0.0018*v_f))+(0.00095*v_g))+(0.00048*v_h))+(0.014*sin((((15.0*v_x)+(9.0*v_z))+(3.8*v_y)))))+(0.008*sin(((21.0*v_y)-(12.0*v_z)))));
 v_depth=abs((mod(((v_lac+0.011)+0.076),0.152)-0.076));
 v_seam_width=((((0.0076+(0.0044*v_m))+(0.00084*v_g))+(0.0045*abs(v_nx)))+(0.005*v_palm));
 v_flag=((mwRamp((-0.19),(-0.091),v_y)*0.45)+(0.65*mwRamp(0.05,0.29,abs(v_x))));
 v_vein=(mwRamp((v_seam_width+0.002),(v_seam_width-0.002),v_depth)*min(1.0,v_flag));
 v_vein*=((mwRamp(0.314,0.226,v_y)*mwRamp((-0.32),(-0.213),v_y))*(0.36+(0.64*mwRamp((-0.61),(-0.17),(v_wide+(0.13*v_m))))));
 v_flank=((mwRamp(0.007,0.001,abs((v_depth-v_seam_width)))*min(1.0,v_flag))*mwRamp((-0.3),(-0.218),v_y));
 v_col=mix(v_low,v_high,(0.18+(0.67*mwRamp((-0.55),0.59,((v_body+(0.145*v_band))+(0.239*v_wide))))));
 v_col=(v_col*((1.0-(0.315*v_flank))+((0.063*min(1.0,v_flag))*sin((v_lac*254.0)))));
 v_col=mix(v_col,(v_chip*(((((0.919+(0.073*v_m))+(0.077*v_f))+(0.044*v_g))+(0.183*v_cr))+(0.094*sin((v_depth*691.0))))),(0.91*v_vein));
 v_graininess+=((0.57*v_vein)-(0.63*v_flank));
 v_col=mix(v_col,v_chip,(((0.14*v_quartz)+(0.148*v_wear))+(0.47*v_pebbles)));
 v_col=(v_col*(((((1.0+(0.045*v_h))+(0.056*v_d))+(0.042*v_g))+(0.026*v_band))*(1.0-(0.47*v_grooves))));
 v_damp=mwRamp((-0.17),(-0.34),(v_y+(0.043*v_body)));
 v_rough=(((((0.59+(0.114*v_body))-(0.2*v_damp))-(0.126*v_wear))+(0.042*v_g))-(0.119*v_vein));
 v_col=(v_col*(1.0-(0.31*v_damp)));
 if(v_biome==1.0){
  v_moss=mwRamp(0.183,0.48,(((((((0.36*v_ny)+(0.22*v_y))+(0.85*v_body))+(0.15*v_g))+(0.114*v_h))+(0.101*v_d))+(0.085*v_grooves)));
  v_col=mix(v_col,(vec3(111.0,128.0,55.0)*((((0.91+(0.24*v_h))+(0.176*v_d))+(0.18*v_g))+(0.19*v_m))),v_moss);
  v_rough=mix(v_rough,0.884,v_moss);
  v_graininess+=(v_moss*((0.34*v_d)+(0.21*v_h)));
 }else{
  if(v_biome==2.0){
   v_frost=mwRamp(0.34,0.58,(((((((0.52*v_ny)+(0.42*v_y))+(0.65*v_body))+(0.11*v_g))+(0.12*v_h))+(0.095*v_d))-(0.12*v_grooves)));
   v_col=mix(v_col,(vec3(213.0,223.0,216.0)*(((0.95+(0.09*v_g))+(0.071*v_h))+(0.065*v_d))),v_frost);
   v_col=mix(v_col,vec3(216.0,225.0,233.0),(0.42*v_quartz));
   v_rough=mix(v_rough,0.59,v_frost);
  }
 }
 v_core=mwRamp(0.43,0.87,v_core);
 v_metal=0.0;
 v_emit=0.0;
 if(v_core>1e-05){
  v_aged=mwRamp(0.18,0.56,(((v_body+(0.21*v_g))+(0.18*v_h))+(0.34*v_grooves)));
  v_brass=mix(vec3(116.0,101.0,79.0),vec3(209.0,178.0,122.0),((0.3+(0.44*v_wear))+(0.22*v_body)));
  v_brass=mix(v_brass,vec3(47.0,88.0,79.0),(0.77*v_aged));
  v_brass=(v_brass*((((1.0+(0.055*v_g))+(0.027*v_h))+(0.026*v_d))*(1.0-(0.35*v_grooves))));
  v_xgap=min(min(min(min((abs((v_x+0.0478))/0.009),(abs((v_x+0.014))/0.01)),(abs((v_x-0.041))/0.0115)),(abs((v_x-0.076))/0.0083)),(abs((v_x-0.112))/0.0105));
  v_frame=((mwRamp(1.26,0.93,v_xgap)*mwRamp(0.038,0.031,abs((v_y-0.194))))*mwRamp(0.029,0.036,v_z));
  v_inset=((mwRamp(0.054,0.046,(v_z-(0.023*v_x)))*mwRamp(0.043,0.03,abs((v_y-0.194))))*mwRamp(0.45,0.83,v_nz));
  v_deep=max(0.0,min(1.0,((0.87*v_inset)+0.28)));
  v_metal=((v_core*(0.54-(0.31*v_aged)))*(1.0-(v_frame*0.91)));
  v_emit=(((((v_frame*v_core)*v_deep)*mwRamp(1.0,0.49,v_xgap))*mwRamp(0.033,0.019,abs((v_y-0.193))))*(0.2+(0.68*mwRamp(0.222,0.166,v_y))));
  v_brass=mix(v_brass,vec3(15.0,30.0,31.0),v_frame);
  v_brass=mix(v_brass,vec3(113.0,203.0,184.0),v_emit);
  v_col=mix(v_col,v_brass,v_core);
  v_rough=mix(v_rough,(((0.43+(0.13*v_aged))+(0.057*v_g))-(0.12*v_wear)),v_core);
  v_graininess*=(1.0-(0.72*v_core));
 }
 return MWResult(v_col,v_rough,v_metal,(v_graininess+((0.22*v_quartz)*(1.0-v_core))),v_emit);
}
