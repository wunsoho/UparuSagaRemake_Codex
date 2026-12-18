using UnityEngine;

public sealed class Campaign : MonoBehaviour {
    enum Page { Title, Map, Deck, Fight, Result }
    Page page;
    Battle battle;
    int stage, unlocked, coins, reserve, reward;
    readonly int[] levels=new int[5];
    readonly Texture2D[] art=new Texture2D[7];
    readonly string[] names={"새잎 언덕","바람 계곡","노을 숲"};
    Texture2D field;
    Font font;
    bool paused;
    float elapsed;
    const string Ink="243458", Blue="3078BC", Mint="138779", Rose="B83C69", Gold="FFDD82";

    void Awake() {
        gameObject.AddComponent<Camera>().clearFlags=CameraClearFlags.SolidColor;
        Screen.orientation=ScreenOrientation.LandscapeLeft;
        font=Resources.Load<Font>("Korean");
        field=Resources.Load<Texture2D>("field");
        for(int i=0;i<7;i++) art[i]=Resources.Load<Texture2D>("unit"+i);
        coins=PlayerPrefs.GetInt("coins");
        unlocked=PlayerPrefs.GetInt("map");
        reserve=PlayerPrefs.GetInt("reserve",4);
        for(int i=0;i<5;i++) levels[i]=PlayerPrefs.GetInt("lv"+i);
    }
    void Save() {
        PlayerPrefs.SetInt("coins",coins);
        PlayerPrefs.SetInt("map",unlocked);
        PlayerPrefs.SetInt("reserve",reserve);
        for(int i=0;i<5;i++) PlayerPrefs.SetInt("lv"+i,levels[i]);
        PlayerPrefs.Save();
    }
    void StartFight() {
        battle=new Battle(stage);
        page=Page.Fight;
        paused=false;
        elapsed=0;
    }
    void Update() {
        if(page!=Page.Fight || paused) return;
        elapsed+=Time.deltaTime;
        while(elapsed>=.02f) { battle.Step(.02f); elapsed-=.02f; }
        if(battle.Result==0) return;
        page=Page.Result;
        reward=0;
        if(battle.Result>0) {
            reward=80+stage*40;
            coins+=reward;
            unlocked=Mathf.Max(unlocked,Mathf.Min(2,stage+1));
            Save();
        }
    }
    static Color Tint(string hex) {
        ColorUtility.TryParseHtmlString("#"+hex,out var c);
        return c;
    }
    void Box(float x,float y,float w,float h,string color,float radius=14) {
        if(w<=0) return;
        GUI.DrawTexture(new Rect(x,y,w,h),Texture2D.whiteTexture,ScaleMode.StretchToFill,true,0,Tint(color),0,radius);
    }
    void Text(float x,float y,float w,float h,string label,int size=24,string color="FFFFFF") {
        var style=new GUIStyle { font=font,fontSize=size,alignment=TextAnchor.MiddleCenter };
        style.normal.textColor=Tint(color);
        GUI.Label(new Rect(x,y,w,h),label,style);
    }
    bool Button(float x,float y,float w,string label,string color=Mint,bool active=true) {
        Box(x,y+5,w,58,Ink);
        Box(x,y,w,58,active?color:"687891");
        Text(x,y,w,58,label,22);
        return active && GUI.Button(new Rect(x,y,w,58),"",GUIStyle.none);
    }
    void Icon(int id,float x,float y,float size) {
        GUI.DrawTexture(new Rect(x-size/2,y-size,size,size),art[id]);
    }
    void OnGUI() {
        float scale=Mathf.Min(Screen.width/1280f,Screen.height/720f);
        GUI.matrix=Matrix4x4.TRS(new Vector3((Screen.width-1280*scale)/2,(Screen.height-720*scale)/2,0),Quaternion.identity,new Vector3(scale,scale,1));
        GUI.DrawTexture(new Rect(0,0,1280,720),field);
        switch(page) {
            case Page.Title:
                Text(0,74,1280,105,"새잎 원정대",80,Ink);
                Text(0,68,1280,105,"새잎 원정대",80,"FFF5C9");
                Icon(5,640,472+6*Mathf.Sin(Time.time*3),270);
                Box(413,478,454,50,Ink);
                Text(413,478,454,50,"친구들을 불러 숲을 지켜 줘!",23);
                if(Button(500,565,280,"모험 시작")) page=Page.Map;
                break;
            case Page.Map:
                Header("원정 지도",Page.Title);
                for(int i=0;i<3;i++) {
                    int x=120+i*355;
                    Box(x,196,330,337,Ink);
                    Icon(i==2?6:i,x+165,348,138);
                    Text(x,357,330,40,(i+1)+"  "+names[i],30,Gold);
                    Text(x,402,330,36,i==1?"섬멸전  ·  적 10마리":"파괴전  ·  적 기지",20);
                    if(Button(x+35,454,260,i<=unlocked?"덱 편성":"잠김",Blue,i<=unlocked)) {
                        stage=i; page=Page.Deck;
                    }
                }
                break;
            case Page.Deck:
                Header(names[stage]+"  /  덱 편성",Page.Map);
                Text(0,114,1280,55,"함께할 네 친구를 골라요. 대기할 친구를 한 명 선택하세요.",24,Ink);
                for(int i=0;i<5;i++) {
                    var s=Species.All[i];
                    int x=55+236*i, cost=60+40*levels[i];
                    Box(x,186,222,364,Ink);
                    Icon(i,x+111,321,127);
                    Text(x,322,222,38,s.Name+"  Lv."+(levels[i]+1),26,Gold);
                    Text(x,360,222,38,s.Role+"  /  소환 "+s.Cost,19);
                    if(Button(x+15,404,192,i==reserve?"대기 중":"출전",i==reserve?Rose:Mint)) {
                        reserve=i; Save();
                    }
                    if(Button(x+15,475,192,levels[i]>=9?"최고 레벨":"강화  "+cost+" G",Blue,coins>=cost && levels[i]<9)) {
                        levels[i]++; coins-=cost; Save();
                    }
                }
                if(Button(500,595,280,"전투 시작")) StartFight();
                break;
            case Page.Fight: Fight(); break;
            case Page.Result:
                Box(315,143,650,433,Ink);
                Icon(battle.Result>0?0:6,640,295,132);
                Text(315,300,650,65,battle.Result>0?"원정 성공":"원정 실패",44,Gold);
                Text(315,373,650,56,reward>0?"보상  +"+reward+" G":"기지가 무너졌어요. 방어형을 먼저 소환해 보세요.",22);
                if(Button(360,460,260,"다시 도전",Blue)) StartFight();
                if(Button(660,460,260,"지도 · 강화")) page=Page.Map;
                break;
        }
    }
    void Header(string title,Page back) {
        Box(35,24,1210,82,Ink);
        if(Button(48,34,150,"뒤로",Blue)) page=back;
        Text(210,24,860,82,title,33);
        Text(1050,24,190,82,coins+" G",26,Gold);
    }
    void Meter(float x,float y,float w,float ratio,string color) {
        Box(x,y,w,14,Ink,7);
        Box(x+2,y+2,(w-4)*ratio,10,color,5);
    }
    void Tower(int x,string color) {
        Box(x-48,315,96,167,Ink);
        Box(x-40,323,80,150,color);
        for(int i=-1;i<=1;i++) Box(x+i*34-14,291,28,53,color,5);
        Box(x-19,404,38,78,Ink);
        Box(x-8,354,16,30,Gold);
    }
    void Fight() {
        var b=battle;
        Box(28,23,1224,100,Ink);
        Text(50,32,398,50,"우리 기지   "+b.Home+" / 600");
        Text(450,32,380,50,names[stage]+"   "+(int)b.Time+"초",23,Gold);
        Text(835,32,380,50,stage==1?"남은 적   "+(10-b.Spawned+b.Units.FindAll(u=>u.Side<0).Count):"적 기지   "+b.Away+" / 600");
        Meter(64,87,370,b.Home/600f,"48EACC");
        Meter(846,87,370,stage==1?(10-b.Spawned+b.Units.FindAll(u=>u.Side<0).Count)/10f:b.Away/600f,"FF7891");
        Text(440,78,400,34,stage==1?"모든 적 제거":"적 기지 파괴",18);
        Tower(84,Blue);
        if(stage!=1) Tower(1196,Rose);
        int row=0;
        foreach(var u in b.Units) {
            float y=465+row++%3*20+4*Mathf.Sin(b.Time*9+row);
            float x=u.X+u.Side*Mathf.Max(0,u.Wait-.8f)*60;
            Box(x-37,y-9,74,16,"25315355");
            GUI.color=u.Flash>0?new Color(1,.5f,.5f):Color.white;
            Icon(u.Side>0?u.Id:6,x,y,94);
            GUI.color=Color.white;
            Meter(x-33,y-104,66,(float)u.HP/u.Max,u.Side>0?"50F5C6":"FF7398");
            if(u.Wait>.8f) Box(Mathf.Lerp(x,u.Aim,(1-u.Wait)*5)-8,y-53,16,16,u.Id==3?"62FF98":Gold);
        }
        Box(30,553,1220,148,Ink);
        Text(45,573,196,55,"마나  "+(int)b.Mana+" / 10");
        Meter(64,643,158,b.Mana/10,"66DFFF");
        int slot=0;
        for(int i=0;i<5;i++) {
            if(i==reserve) continue;
            int x=256+205*slot++;
            bool ready=b.Mana>=Species.All[i].Cost && b.Cooldown[i]<=0;
            Box(x,568,190,118,ready?Mint:"465476");
            Icon(i,x+48,662,87);
            Text(x+89,579,95,46,Species.All[i].Name);
            Text(x+88,625,95,45,b.Cooldown[i]>0?b.Cooldown[i].ToString("0.0")+"초":"마나 "+Species.All[i].Cost,21,Gold);
            if(!paused && GUI.Button(new Rect(x,568,190,118),"",GUIStyle.none)) b.Summon(i,levels[i]);
        }
        if(!paused && Button(1080,596,150,"일시정지",Blue)) paused=true;
        if(!paused) return;
        Box(400,166,480,353,Ink);
        Text(400,183,480,60,"일시정지",34);
        if(Button(510,255,260,"계속하기")) paused=false;
        if(Button(510,339,260,"다시 시작",Blue)) StartFight();
        if(Button(510,423,260,"지도 돌아가기",Rose)) page=Page.Map;
    }
}
