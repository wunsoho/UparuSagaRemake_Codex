using System;
for(int stage=0;stage<3;stage++) {
    foreach(bool defend in new[]{false,true}) {
        var b=new Battle(stage);
        int i=0;
        int[] deck={2,1,0,3};
        for(int t=0;t<9000 && b.Result==0;t++) {
            if(defend && b.Summon(deck[i%4],0)) i++;
            b.Step(.02f);
        }
        Console.WriteLine($"{stage+1} {defend} {b.Result} {b.Time:F1}");
        if(b.Result!=(defend?1:-1)) throw new Exception();
    }
}
var test=new Battle(0);
if(!test.Summon(1,0)||test.Summon(1,0)||test.Summon(2,0)||test.Mana!=2) throw new Exception();
Console.WriteLine("6 battles and summon checks passed.");
if(Array.IndexOf(args,"--play")>=0) {
    for(int stage=0;stage<3;stage++) {
        var b=new Battle(stage);
        while(b.Result==0) {
            var lane=new string('.',61).ToCharArray();
            foreach(var u in b.Units) lane[(int)((u.X-132)*60/1016)]=u.Side<0?'X':(char)('1'+u.Id);
            Console.WriteLine($"Stage {stage+1} | HP {b.Home} [{new string(lane)}] "+(stage==1?$"Spawned {b.Spawned}/10":$"HP {b.Away}"));
            Console.Write($"Mana {b.Mana:F1} | 1 Rabbit(2) 2 Penguin(4) 3 Panda(5) 4 Chick(3) 5 Fox(4) | Enter +1s, q quit > ");
            string line=Console.ReadLine();
            if(line==null || line=="q") return;
            foreach(char key in line) if(key>='1' && key<='5') b.Summon(key-'1',0);
            for(int tick=0;tick<50;tick++) b.Step(.02f);
        }
        Console.WriteLine(b.Result>0?"Victory":"Defeat");
        if(b.Result<0) break;
    }
}
