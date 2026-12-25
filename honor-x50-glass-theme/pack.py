import zipfile,io
from PIL import Image
o='out/'
def jpg(p,size=None):
    i=Image.open(p).convert('RGB'); i=i.resize(size,Image.LANCZOS) if size else i
    b=io.BytesIO(); i.save(b,'JPEG',quality=96,subsampling=0); return b.getvalue()
PK=dict(phone='com.hihonor.contacts com.android.dialer com.google.android.dialer',contacts='com.android.contacts com.google.android.contacts',
messages='com.hihonor.mms com.android.mms com.google.android.apps.messaging',camera='com.hihonor.camera com.huawei.camera',gallery='com.hihonor.photos com.android.gallery3d com.google.android.apps.photos',
settings='com.android.settings',clock='com.hihonor.deskclock com.android.deskclock',calendar='com.hihonor.calendar com.android.calendar com.google.android.calendar',
calculator='com.hihonor.calculator com.android.calculator2',files='com.hihonor.filemanager com.huawei.filemanager',notes='com.hihonor.notepad com.example.android.notepad',
email='com.hihonor.email com.android.email',music='com.hihonor.music com.android.mediacenter',video='com.hihonor.himovie com.huawei.himovie',weather='com.hihonor.android.totemweather com.huawei.android.totemweather',
browser='com.hihonor.browser com.hihonor.baidu.browser com.android.browser',store='com.hihonor.appmarket com.huawei.appmarket',recorder='com.hihonor.soundrecorder com.android.soundrecorder',
themes='com.hihonor.android.thememanager com.huawei.android.thememanager',security='com.hihonor.systemmanager com.huawei.systemmanager',health='com.hihonor.health com.huawei.health',
whatsapp='com.whatsapp com.whatsapp.w4b',facebook='com.facebook.katana com.facebook.lite',messenger='com.facebook.orca',instagram='com.instagram.android',youtube='com.google.android.youtube',
tiktok='com.zhiliaoapp.musically com.ss.android.ugc.trill',telegram='org.telegram.messenger',chrome='com.android.chrome',gmail='com.google.android.gm',maps='com.google.android.apps.maps',play='com.android.vending',snapchat='com.snapchat.android',x='com.twitter.android',spotify='com.spotify.music',drive='com.google.android.apps.docs')
ic=io.BytesIO()
with zipfile.ZipFile(ic,'w',zipfile.ZIP_STORED) as z:
    for k,v in PK.items():
        for p in v.split(): z.write(f'{o}icons/{k}.png',p+'.png')
xml='''<?xml version="1.0" encoding="UTF-8"?>
<HwTheme>
<title>Zujaj</title>
<title-cn>Zujaj</title-cn>
<author>annes-med</author>
<designer>annes-med</designer>
<screen>FHD</screen>
<version>13.0</version>
<font>Default</font>
<font-cn>Default</font-cn>
<briefinfo>Liquid glass</briefinfo>
</HwTheme>
'''
L,H=jpg(o+'lock.png'),jpg(o+'home.png')
sz=(1080,2348)
with zipfile.ZipFile('Zujaj.hnt','w',zipfile.ZIP_STORED) as z:
    z.writestr('description.xml',xml); z.writestr('icons',ic.getvalue())
    z.writestr('wallpaper/home_wallpaper_0.jpg',H); z.writestr('wallpaper/unlock_wallpaper_0.jpg',L)
    for n,p in [('cover','pv_lock'),('preview_unlock_0','pv_lock'),('preview_widget_0','pv_home'),('preview_icons_0','pv_icons')]:
        z.writestr(f'preview/{n}.jpg',jpg(f'{o}{p}.png',sz))
open('zujaj-lock.jpg','wb').write(L);open('zujaj-home.jpg','wb').write(H)
with zipfile.ZipFile('zujaj-icons.zip','w') as z:
    for k in PK: z.write(f'{o}icons/{k}.png',k+'.png')
assert zipfile.ZipFile('Zujaj.hnt').testzip() is None
