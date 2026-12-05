import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

// Login background from the design kit (design/assets/login-background.svg,
// copied to app/assets/login-background.svg). Inlined as XML because the
// project has no SVG transformer; scales like background-size: cover.
const xml = `<svg xmlns="http://www.w3.org/2000/svg" width="955" height="1528" viewBox="0 0 955 1528" preserveAspectRatio="xMidYMid slice">
<defs><clipPath id="c"><rect width="955" height="1528"/></clipPath></defs><g clip-path="url(#c)">
<rect width="955" height="1528" fill="#E7F3F1"/>
<circle cx="70.0" cy="130.0" r="450.0" fill="#CFE9E5" opacity="1"/>
<circle cx="935.0" cy="1408.0" r="380.0" fill="#0F766E" opacity=".9"/>
<circle cx="90.0" cy="1198.0" r="210.0" fill="#F6E3B4" opacity="1"/>
<circle cx="725.0" cy="290.0" r="110.0" fill="#FFFFFF" opacity=".55"/>
<g transform="rotate(-25.0 150.0 240.0)" opacity="0.9"><g transform="translate(90 180) scale(1.2 1.2)"><path d="M50 5C80 25 85 70 50 95 15 70 20 25 50 5z" fill="#7CC4BA"></path><path d="M50 12v78" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="2.5"></path></g></g>
<g transform="rotate(20.0 205.0 285.0)" opacity="0.7"><g transform="translate(170 250) scale(0.7 0.7)"><path d="M50 5C80 25 85 70 50 95 15 70 20 25 50 5z" fill="#0F766E"></path><path d="M50 12v78" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="2.5"></path></g></g>
<g transform="rotate(35.0 815.0 1195.0)" opacity="0.8"><g transform="translate(740 1120) scale(1.5 1.5)"><path d="M50 5C80 25 85 70 50 95 15 70 20 25 50 5z" fill="#7CC4BA"></path><path d="M50 12v78" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="2.5"></path></g></g>
<g transform="rotate(-15.0 705.0 1335.0)" opacity="0.95"><g transform="translate(660 1290) scale(0.9 0.9)"><path d="M50 5C80 25 85 70 50 95 15 70 20 25 50 5z" fill="#F6E3B4"></path><path d="M50 12v78" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="2.5"></path></g></g>
<g transform="rotate(10.0 115.0 1405.0)" opacity="0.55"><g transform="translate(60 1350) scale(1.1 1.1)"><path d="M50 5C80 25 85 70 50 95 15 70 20 25 50 5z" fill="#0F766E"></path><path d="M50 12v78" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="2.5"></path></g></g>
<g transform="rotate(60.0 840.0 130.0)" opacity="0.35"><g transform="translate(800 90) scale(0.8 0.8)"><path d="M50 5C80 25 85 70 50 95 15 70 20 25 50 5z" fill="#0F766E"></path><path d="M50 12v78" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="2.5"></path></g></g>
<g transform="rotate(-10.0 740.0 120.0)" opacity="0.95"><g transform="translate(680 60) scale(1.2 1.2)"><path d="M50 88C20 66 6 50 6 32 6 18 17 8 30 8c9 0 16 5 20 12 4-7 11-12 20-12 13 0 24 10 24 24 0 18-14 34-44 56z" fill="#F4A99A"></path><path d="M14 44h20l6-12 10 26 8-18 5 4h23" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"></path></g></g>
<g transform="rotate(12.0 455.0 185.0)" opacity="0.55"><g transform="translate(420 150) scale(0.7 0.7)"><path d="M38 10h24v28h28v24H62v28H38V62H10V38h28z" fill="#0F766E"></path></g></g>
<g transform="rotate(-35.0 615.0 315.0)" opacity="1"><g transform="translate(560 260) scale(1.1 1.1)"><rect x="10" y="35" width="80" height="30" rx="15" fill="#FFFFFF"></rect><path d="M50 35h25a15 15 0 0 1 0 30H50z" fill="#7CC4BA"></path></g></g>
<g transform="rotate(15.0 345.0 105.0)" opacity="0.45"><g transform="translate(300 60) scale(0.9 0.9)"><path d="M25 10v25a20 20 0 0 0 40 0V10" fill="none" stroke="#0F766E" stroke-width="7" stroke-linecap="round"></path><path d="M45 55v12a18 18 0 0 0 36 0V58" fill="none" stroke="#0F766E" stroke-width="7" stroke-linecap="round"></path><circle cx="81" cy="50" r="10" fill="none" stroke="#0F766E" stroke-width="7"></circle></g></g>
<g transform="rotate(0.0 280.0 350.0)" opacity="0.35"><g transform="translate(80 320) scale(1 1)"><path d="M0 30h120l14-24 18 48 16-36 12 12h220" fill="none" stroke="#0F766E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"></path></g></g>
<g transform="rotate(12.0 195.0 1135.0)" opacity="0.8"><g transform="translate(120 1060) scale(1.5 1.5)"><path d="M50 88C20 66 6 50 6 32 6 18 17 8 30 8c9 0 16 5 20 12 4-7 11-12 20-12 13 0 24 10 24 24 0 18-14 34-44 56z" fill="#FFFFFF"></path><path d="M14 44h20l6-12 10 26 8-18 5 4h23" fill="none" stroke="#0F766E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"></path></g></g>
<g transform="rotate(-15.0 420.0 1200.0)" opacity="1"><g transform="translate(380 1160) scale(0.8 0.8)"><path d="M38 10h24v28h28v24H62v28H38V62H10V38h28z" fill="#F6E3B4"></path></g></g>
<g transform="rotate(25.0 530.0 1100.0)" opacity="0.95"><g transform="translate(470 1040) scale(1.2 1.2)"><rect x="10" y="35" width="80" height="30" rx="15" fill="#F4A99A"></rect><path d="M50 35h25a15 15 0 0 1 0 30H50z" fill="#FFFFFF"></path></g></g>
<g transform="rotate(-20.0 355.0 1385.0)" opacity="0.7"><g transform="translate(300 1330) scale(1.1 1.1)"><path d="M25 10v25a20 20 0 0 0 40 0V10" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"></path><path d="M45 55v12a18 18 0 0 0 36 0V58" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"></path><circle cx="81" cy="50" r="10" fill="none" stroke="#FFFFFF" stroke-width="7"></circle></g></g>
<g transform="rotate(0.0 585.0 1295.0)" opacity="0.75"><g transform="translate(540 1250) scale(0.9 0.9)"><path d="M38 10h24v28h28v24H62v28H38V62H10V38h28z" fill="#FFFFFF"></path></g></g>
<g transform="rotate(0.0 690.0 1450.0)" opacity="0.6"><g transform="translate(480 1420) scale(1.05 1)"><path d="M0 30h120l14-24 18 48 16-36 12 12h220" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"></path></g></g>
</g></svg>`;

function LoginBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
}

export default LoginBackground;
