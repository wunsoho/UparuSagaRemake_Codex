using System;
using System.Collections.Generic;

public class Species {
    public readonly string Name, Role;
    public readonly int Cost, HP, Power, Reach, Speed;
    public Species(string name,string role,int cost,int hp,int power,int reach,int speed) {
        Name=name; Role=role; Cost=cost; HP=hp; Power=power; Reach=reach; Speed=speed;
    }
    public static readonly Species[] All={
        new Species("토리","근접",2,105,23,64,108),
        new Species("포포","원거리",4,78,26,230,72),
        new Species("바오","방어",5,340,16,70,50),
        new Species("삐유","치유",3,85,19,165,76),
        new Species("루비","돌격",4,145,39,68,132)
    };
}

public sealed class Fighter {
    public int Id, Side, HP, Max, Power;
    public float X, Wait, Flash, Aim;
    public Species Kind => Species.All[Id];
    public Fighter(int id,int side,int level) {
        Id=id; Side=side; X=side==1?132:1148;
        Max=HP=Kind.HP*(10+level)/10;
        Power=Kind.Power*(10+level)/10;
    }
}

public sealed class Battle {
    public const int BaseHP=600;
    public readonly List<Fighter> Units=new List<Fighter>();
    public readonly int Stage;
    public readonly float[] Cooldown=new float[5];
    public int Home=BaseHP, Away=BaseHP, Result, Spawned;
    public float Mana=6, Time;
    float next=1;
    static readonly int[] wave={0,1,0,2,4,1,0,4,2,1};
    public Battle(int stage) { Stage=stage; }
    public bool Summon(int id,int level) {
        var cost=Species.All[id].Cost;
        if(Result!=0 || Cooldown[id]>0 || Mana<cost) return false;
        Units.Add(new Fighter(id,1,level));
        Mana-=cost;
        Cooldown[id]=1.6f;
        return true;
    }
    public void Step(float dt) {
        if(Result!=0) return;
        Time+=dt;
        Mana=Math.Min(10,Mana+dt*1.14f);
        for(int i=0;i<5;i++) Cooldown[i]=Math.Max(0,Cooldown[i]-dt);
        if(Time>=next && (Stage!=1 || Spawned<10)) {
            Units.Add(new Fighter(wave[Spawned%10],-1,Stage));
            Spawned++;
            next=Time+4.3f-Stage*.5f;
        }
        foreach(var u in Units) {
            if(u.HP<=0) continue;
            u.Wait-=dt; u.Flash-=dt;
            float goal=u.Side==1?1148:132;
            float distance=Math.Abs(goal-u.X);
            Fighter target=null, patient=null;
            foreach(var v in Units) {
                if(v.HP<=0) continue;
                float d=Math.Abs(u.X-v.X);
                if(v.Side!=u.Side && d<=distance) { distance=d; target=v; }
                if(v.Side==u.Side && v!=u && v.HP<v.Max && d<=u.Kind.Reach &&
                    (patient==null || v.HP<patient.HP)) patient=v;
            }
            if(u.Id==3 && patient!=null) {
                if(u.Wait<=0) {
                    patient.HP=Math.Min(patient.Max,patient.HP+u.Power);
                    u.Wait=1; u.Aim=patient.X;
                }
            } else if(distance>u.Kind.Reach) {
                u.X+=u.Side*Math.Min(distance-u.Kind.Reach,u.Kind.Speed*dt);
            } else if(u.Wait<=0) {
                u.Aim=target==null?goal:target.X;
                u.Wait=1;
                if(target!=null) { target.HP-=u.Power; target.Flash=.16f; }
                else if(u.Side<0) Home=Math.Max(0,Home-u.Power);
                else if(Stage!=1) Away=Math.Max(0,Away-u.Power);
            }
        }
        Units.RemoveAll(u=>u.HP<=0);
        if(Home==0) Result=-1;
        else if(Away==0 || (Stage==1 && Spawned==10 && !Units.Exists(u=>u.Side<0))) Result=1;
    }
}
