#include "Gallery.h"
#include "Kismet/GameplayStatics.h"
#include "Components/AudioComponent.h"
#include "Sound/SoundWave.h"
#include "Animation/AnimSequence.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/Canvas.h"
#include "Engine/DirectionalLight.h"
#include "Engine/Engine.h"
#include "Engine/PointLight.h"
#include "Engine/StaticMesh.h"
#include "Engine/SkeletalMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/KismetSystemLibrary.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Modules/ModuleManager.h"
#include "Misc/App.h"
#include "UObject/ConstructorHelpers.h"
#include "UnrealClient.h"

IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl, Jinglianshan, "Jinglianshan");

namespace
{
FLinearColor Dye(uint32 C)
{
    return FLinearColor::FromSRGBColor(FColor(C >> 16, C >> 8, C));
}
constexpr uint32 Wood=0x552d32, Vermilion=0xb04430, Ink=0x12313b, Gold=0xe2a756;
constexpr uint32 Jade=0x287271, Stone=0x718a88, Silk=0xffbf71;
}

AGalleryMode::AGalleryMode()
{
    HUDClass=AGalleryDisplay::StaticClass();
    DefaultPawnClass=nullptr;
    PrimaryActorTick.bCanEverTick=true;
    PrimaryActorTick.bStartWithTickEnabled=true;
    Box=ConstructorHelpers::FObjectFinder<UStaticMesh>(TEXT("/Engine/BasicShapes/Cube")).Object;
    Orb=ConstructorHelpers::FObjectFinder<UStaticMesh>(TEXT("/Engine/BasicShapes/Sphere")).Object;
    Round=ConstructorHelpers::FObjectFinder<UStaticMesh>(TEXT("/Engine/BasicShapes/Cylinder")).Object;
    Paint=ConstructorHelpers::FObjectFinder<UMaterialInterface>(TEXT("/Engine/BasicShapes/BasicShapeMaterial")).Object;

}

void AGalleryMode::BeginPlay()
{
    Super::BeginPlay();
    Glow=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Visitor/SilkLight.SilkLight"));
    Costume=LoadObject<USkeletalMesh>(nullptr,TEXT("/Game/Generated/Visitor/Traveller.Traveller"));
    Greeting=LoadObject<UAnimSequence>(nullptr,TEXT("/Game/Generated/Visitor/Traveller_Anim.Traveller_Anim"));
    UWorld* W=GetWorld();
    auto* PC=W->GetFirstPlayerController();
    IceCostume=LoadObject<USkeletalMesh>(nullptr,TEXT("/Game/Generated/Visitor/Keeper.Keeper"));
    Frost=LoadObject<UAnimSequence>(nullptr,TEXT("/Game/Generated/Visitor/Keeper_Anim.Keeper_Anim"));
    Chimes=LoadObject<USoundWave>(nullptr,TEXT("/Game/Generated/Visitor/Chimes.Chimes"));
    if (!PC || !Costume || !Greeting || !Box || !Orb || !Round || !Paint || !Glow) return;
    bTour=FParse::Param(FCommandLine::Get(),TEXT("GalleryTour"));
    bKeeperTour=bTour && FParse::Param(FCommandLine::Get(),TEXT("KeeperTour"));
    if(bTour && FParse::Param(FCommandLine::Get(),TEXT("GalleryFilm"))){
        FApp::SetFixedDeltaTime(1.0 / 30.0);
        FApp::SetUseFixedTimeStep(true);
        FilmFrame=0;
    }
    if(!IceCostume || !Frost || !Chimes || !IceCostume->FindMorphTarget(TEXT("FollowLight")) || !IceCostume->FindMorphTarget(TEXT("Blink")) || !Costume->FindMorphTarget(TEXT("Blink")) || !Costume->FindMorphTarget(TEXT("Welcome"))){
        UE_LOG(LogTemp,Error,TEXT("JLS_MISSING_EXPRESSION"));
        if(bTour) UKismetSystemLibrary::QuitGame(this,PC,EQuitPreference::Quit,false);
        return;
    }
    Lens=W->SpawnActor<ACameraActor>();
    PC->bAutoManageActiveCameraTarget=false;
    PC->SetViewTarget(Lens);
    PC->bShowMouseCursor=false;
    if(!bTour) PC->SetInputMode(FInputModeGameOnly().SetConsumeCaptureMouseDown(false));
    auto* Cam=Lens->GetCameraComponent();
    Cam->bConstrainAspectRatio=false;
    Cam->SetFieldOfView(49);
    Cam->PostProcessSettings.bOverride_AutoExposureBias=true;
    Cam->PostProcessSettings.AutoExposureBias=0;
    Cam->PostProcessSettings.bOverride_VignetteIntensity=true;
    Cam->PostProcessSettings.VignetteIntensity=.42f;
    auto* Stage=W->SpawnActor<AActor>();
    auto* Root=NewObject<USceneComponent>(Stage);
    Stage->SetRootComponent(Root);
    Root->RegisterComponent();
    Visitor=NewObject<USkeletalMeshComponent>(Stage);
    Visitor->SetupAttachment(Root);
    Visitor->SetSkeletalMeshAsset(Costume);
    Visitor->SetCastShadow(false);
    Visitor->SetRelativeLocationAndRotation(FVector(0,0,-5),FRotator(0,-90,0));
    Visitor->RegisterComponent();
    Visitor->SetAnimationMode(EAnimationMode::AnimationSingleNode);
    Visitor->PlayAnimation(Greeting,false);
    LastBow=0;
    UE_LOG(LogTemp,Display,TEXT("JLS_VISITOR bounds %s"),*Visitor->Bounds.GetBox().ToString());

    Scenery=NewObject<USceneComponent>(Stage);
    Scenery->SetupAttachment(Root);
    Scenery->RegisterComponent();

    // Shared mesh and pigment groups keep repetition out of actor tick.
    TMap<uint64,UInstancedStaticMeshComponent*> Groups;
    auto Group=[&](UStaticMesh* Shape,uint32 Tint,bool Lit=false){
        uint64 Key=uint64(Tint)+(uint64(Shape==Box?1:Shape==Orb?2:3)<<32)+(uint64(Lit)<<36);
        if(auto** Found=Groups.Find(Key)) return *Found;
        auto* C=NewObject<UInstancedStaticMeshComponent>(Stage);
        C->SetupAttachment(Scenery);
        C->SetStaticMesh(Shape);
        C->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        C->SetCastShadow(!Lit);
        auto* Mat=UMaterialInstanceDynamic::Create(Lit?Glow.Get():Paint.Get(),C);
        Mat->SetVectorParameterValue(TEXT("Color"),Dye(Tint)*(Lit && Tint==0xff7a32?3.5f:1.f));
        C->SetMaterial(0,Mat);
        C->RegisterComponent();
        Groups.Add(Key,C);
        return C;
    };
    auto Piece=[&](UStaticMesh* Shape,uint32 Tint,FVector P,FVector D,FRotator R=FRotator::ZeroRotator,bool Lit=false){
        Group(Shape,Tint,Lit)->AddInstance(FTransform(R,P,D/100.));
    };
    auto Beam=[&](FVector A,FVector B,double Width,uint32 Tint){
        Piece(Box,Tint,(A+B)*.5,FVector((B-A).Length()+1,Width,Width),(B-A).Rotation());
    };
    auto Lamp=[&](FVector P){
        Piece(Orb,0xff7a32,P,{35,35,47},{0,0,0},true);
        for(int S:{-1,1}) Piece(Round,Gold,P+FVector(0,0,21*S),{22,22,5});
        Piece(Round,Gold,P+FVector(0,0,48),{1.5,1.5,52});
        Piece(Round,Vermilion,P-FVector(0,0,40),{4,4,33});
        for(int I=-3;I<=3;I++)
            Piece(Round,0xc95121,P+FVector(0,0,I*5),{35.-I*I*.8,35.-I*I*.8,.7});
    };
    // Moon aperture, concentric brass inlay and alternating open fretwork.
    auto Arc=[&](double X,double Radius,double Width,uint32 Tint){
        FVector A(X,Radius,147);
        for(int I=1;I<=96;I++){
            double T=2.*PI*I/96;
            FVector B(X,Radius*cos(T),147+Radius*sin(T));
            Beam(A,B,Width,Tint);
            A=B;
        }
    };
    Piece(Box,Ink,{-630,0,300},{20,3800,1800},{0,0,0},true);
    Piece(Round,0x5c8c95,{-591,0,147},{850,850,12},{90,0,0},true);
    Piece(Round,0xffd5a0,{-575,-40,218},{246,246,10},{90,0,0},true);
    FRandomStream Rng(1859);
    for(int Layer=0;Layer<3;Layer++){
        for(int I=-12;I<=12;I++){
            double H=Rng.FRandRange(100,240)-Layer*54+abs(I)*8;
            Piece(Orb,Layer==0?0x416c72:Layer==1?0x264a58:0x112d3d,
                {-540.+Layer*65,I*53.,H-386},{75,180,570},FRotator(0,0,Rng.FRandRange(-12,12)),true);
        }
    }
    // Cloud wisps and trailing swallow silhouettes in the screen behind the visitor.
    for(int I=0;I<23;I++){
        double Y=(I%2?1.:-1.)*(205+Rng.FRandRange(-68,190));
        double Z=Rng.FRandRange(100,322);
        Piece(Orb,I%3?0x7fa2a0:0xbabfa3,{-559.,Y,Z},{3,Rng.FRandRange(58.,230.),Rng.FRandRange(1.5,7.)},FRotator(0,0,-2),true);
    }
    for(int I=0;I<7;I++){
        double Y=-190.+I*28;
        double Z=230.+24*sin(I*.81);
        for(int S:{-1,1})
            Piece(Orb,0x16313d,{-553.,Y+S*5,Z},{2,12.,2.2},FRotator(0,0,S*22.),true);
    }
    Arc(-180,197,21,Wood);
    Arc(-166,190,4,Gold);
    Arc(-172,217,4,Gold);
    for(int I=-20;I<=20;I++){
        Piece(Box,I%2?0x233b43:0x29424b,{0,I*42.,-23},{1800,41.2,14});
    }
    for(int I=0;I<4;I++){
        double D=385.-I*17.;
        Piece(Round,I==0?Wood:I==1?Gold:I==2?Jade:Ink,{0,0,-14.+I*4},{D,D,4});
    }
    Piece(Orb,0x09191c,{0,0,.55},{65,97,.4},{0,0,0},true);
    for(int I=0;I<48;I++){
        double A=2.*PI*I/48;
        Piece(Box,Gold,{151*cos(A),151*sin(A),.2},{I%4?6.:15.,1.35,.35},FRotator(0,360.*I/48,0));
    }
    for(int S:{-1,1}){
        for(int K=0;K<3;K++){
            double X=-168+K*293;
            Piece(Round,Vermilion,{X,S*264.,190},{38,38,410});
            for(double Z:{8.,40.,322.,344.,356.})
                Piece(Round,Gold,{X,S*264.,Z},{45,45,Z==8?19.:5.});
            for(int J=0;J<4;J++)
                Piece(Box,J%2?Wood:Jade,{X,S*264.,363.+J*14},{56.+J*30,55.+J*33,14});
            Lamp({X+25,S*207.,273});
        }
        Piece(Box,Wood,{-190,S*520.,181},{15,562,410});
        for(int I=0;I<16;I++){
            double Y=S*(231.+24.*I);
            Piece(Box,Gold,{-178,Y,172},{8,3,356});
            for(int J=0;J<5;J++){
                double Z=60.+J*62;
                Beam({-174,Y,Z-20},{-174,Y+S*24,Z+20},3,J%2?Gold:Jade);
                Beam({-174,Y,Z+20},{-174,Y+S*24,Z-20},3,J%2?Gold:Jade);
            }
        }
        for(int K=0;K<9;K++){
            double Y=S*(270.+55*K);
            double Z=424.+1.5*K*K;
            Piece(Box,Ink,{-68,Y,Z},{620,62,32},FRotator(0,0,-S*K*3));
            Piece(Box,Gold,{245,Y,Z-9},{12,62,7},FRotator(0,0,-S*K*3));
        }
        for(int K=0;K<5;K++){
            double Y=S*(155.+K*16);
            FVector A(-140,Y,0), B(-132,Y+S*Rng.FRandRange(-55,25),Rng.FRandRange(175,342));
            Beam(A,B,4,Jade);
            for(int J=0;J<14;J++){
                auto P=FMath::Lerp(A,B,Rng.FRandRange(.2,1.));
                double T=Rng.FRandRange(-1.,1.);
                Piece(Orb,J%2?0x3f9880:0x28675e,P+FVector(0,14*T,10),{2,8,49},FRotator(0,0,65*T));
            }
        }
    }
    for(int I=0;I<3;I++) Piece(Box,I==1?Gold:Wood,{-159,0,362.+I*19},{56,1600,I==1?4.:25.});
    auto Sun=[&](FRotator Rot,FColor Hue,float Lux,bool Shadow){
        auto* A=W->SpawnActor<ADirectionalLight>();
        auto* L=A->GetLightComponent();
        L->SetMobility(EComponentMobility::Movable);
        A->SetActorRotation(Rot);
        L->SetLightColor(Hue);
        L->SetIntensity(Lux);
        L->SetCastShadows(Shadow);
        CastChecked<UDirectionalLightComponent>(L)->SetForwardShadingPriority(Shadow?2:0);
    };
    Sun({-41,144,0},{255,225,190},3.25f,true);
    Sun({-6,176,0},{255,218,195},2.45f,false);
    Sun({-18,-117,0},{160,208,255},2.1f,false);
    Sun({-30,35,0},{255,201,132},4.2f,false);
    Petals=Group(Orb,0xff9895);
    for(int I=0;I<72;I++) Petals->AddInstance(FTransform::Identity);
    UE_LOG(LogTemp,Display,TEXT("JLS_GROUPS %d"),Groups.Num());
    Select(0);
}
void AGalleryMode::Select(int32 Index)
{
    View=Index;
    Inspection.Reset();
    Scenery->SetVisibility(true,true);
    UE_LOG(LogTemp,Display,TEXT("JLS_VIEW %d"),View);
}

void AGalleryMode::Tick(float Delta)
{
    Super::Tick(Delta);
    if (!Lens || !Petals) return;
    auto* PC=GetWorld()->GetFirstPlayerController();
    if(!PC) return;
    Time+=Delta;
    if(bTour && !bKeeper && ((Time-Delta<1 && Time>=1) || (Time-Delta<4 && Time>=4))){
        for(FName Bone:{FName("Root"),FName("Head"),FName("Foot_L")})
            UE_LOG(LogTemp,Display,TEXT("JLS_BONE %s %s"),*Bone.ToString(),*Visitor->GetSocketTransform(Bone).ToString());
        UE_LOG(LogTemp,Display,TEXT("JLS_RENDER %s %d"),*Visitor->Bounds.GetBox().ToString(),Visitor->WasRecentlyRendered());
    }
    if (bTour && !bKeeper && Time>.2f && Time<7.4f){
        const FVector Head=Visitor->GetSocketLocation(TEXT("Head"));
        const FVector Foot=Visitor->GetSocketLocation(TEXT("Foot_L"));
        if (Head.ContainsNaN() || Foot.ContainsNaN() || Head.Z-Foot.Z<125 || Head.Z-Foot.Z>159 || FMath::Abs(Foot.Z-7)>1){
            UE_LOG(LogTemp,Error,TEXT("JLS_INVALID_POSE head %s foot %s"),*Head.ToString(),*Foot.ToString());
            UKismetSystemLibrary::QuitGame(this,PC,EQuitPreference::Quit,false);
            return;
        }
    }
    auto Key=[PC](FKey K){return PC->WasInputKeyJustPressed(K);};
    auto Perform=[this](){
        auto* Clip=bKeeper ? Frost.Get() : Greeting.Get();
        if(Time-LastBow<Clip->GetPlayLength()) return;
        Visitor->PlayAnimation(Clip,false);
        if(IsValid(Player)) Player->Stop();
        if(bKeeper) Player=UGameplayStatics::SpawnSound2D(this,Chimes,.65f);
        LastBow=Time;
    };
    auto Switch=[this,&Perform](){
        Visitor->Stop();
        Visitor->ClearMorphTargets();
        bKeeper=!bKeeper;
        Visitor->SetSkeletalMeshAsset(bKeeper ? IceCostume.Get() : Costume.Get());
        Visitor->SetRelativeLocation(FVector(0,0,bKeeper?.4:-5.));
        Select(0);
        LastBow=-10;
        Perform();
    };
    if(bKeeperTour){
        if(Step==0 && Time>.45f){ Switch(); Step++; }
        else if(Step==1 && Time>1.45f){ Perform(); Step++; }
        else if(Step==2 && Time>2.35f){ Select(1); Step++; }
        else if(Step==3 && Time>5.6f){ Perform(); Step++; }
        else if(Step==4 && Time>6.3f){ Select(0); Step++; }
        else if(Step==5 && Time>10.85f){ Switch(); Step++; }
        else if(Step==6 && Time>12.2f){ UKismetSystemLibrary::QuitGame(this,PC,EQuitPreference::Quit,false); Step++; }
    }
    if(Key(EKeys::Four)) Switch();
    if(Key(EKeys::One)||Key(EKeys::BackSpace)) Select(0);
    if(Key(EKeys::Two)) Select(1);
    if(Key(EKeys::Three)) Select(2);
    if(Key(EKeys::SpaceBar)) Perform();
    // Lower the gaze into the bow. Meet the visitor with a smile on the rise.
    const float Age=Time-LastBow;
    const auto Close=[](float T,float Shut,float Hold,float Open){
        return FMath::SmoothStep(0.f,Shut,T)-FMath::SmoothStep(Hold,Open,T);
    };
    const float BowLids=Close(Age-.52f,.15f,1.02f,1.24f);
    const float IdleLids=Age<3.f ? 0.f : Close(FMath::Fmod(Age-3.f,4.63f)-1.07f,.08f,.12f,.27f);
    const float Welcome=FMath::SmoothStep(1.72f,2.84f,Age)*( .86f+.12f*FMath::Sin(Age*1.81f));
    if(bKeeper){
        const float Blink=FMath::Max(FMath::Max(Close(Age-.2f,.10f,.17f,.31f),Close(Age-2.1f,.09f,.18f,.35f)),FMath::Max(Close(Age-3.49f,.10f,.15f,.32f),Age>5.f?IdleLids:0.f));
        Visitor->SetMorphTarget(TEXT("Blink"),Blink);
        Visitor->SetMorphTarget(TEXT("FollowLight"),Close(Age-.21f,.33f,2.79f,3.54f)*(1-Blink));
        Visitor->SetMorphTarget(TEXT("Notice"),Close(Age-.12f,.37f,.93f,1.66f));
        Visitor->SetMorphTarget(TEXT("Delight"),Close(Age-1.48f,.57f,1.78f,3.15f));
    } else {
    Visitor->SetMorphTarget(TEXT("Blink"),FMath::Max(BowLids,IdleLids));
    Visitor->SetMorphTarget(TEXT("Welcome"),Welcome);
    }
    if(Key(EKeys::W)) bWind=!bWind;
    if(Key(EKeys::Escape)){
        if(View) Select(0);
        else if(bKeeper) Switch();
        else UKismetSystemLibrary::QuitGame(this,PC,EQuitPreference::Quit,false);
    }
    if(bTour && !bKeeperTour){
        if(Step==0 && Time>.35f){ Step++; }
        else if(Step==1 && Time>1.75f){ FScreenshotRequest::RequestScreenshot(TEXT("Gate.png"),true,false); Step++; }
        else if(Step==2 && Time>3.6f){ Select(1); Step++; }
        else if(Step==3 && Time>4.4f){ FScreenshotRequest::RequestScreenshot(TEXT("Portrait.png"),true,false); Step++; }
        else if(Step==4 && Time>5.1f){ Select(2); Step++; }
        else if(Step==5 && Time>5.9f){ FScreenshotRequest::RequestScreenshot(TEXT("Court.png"),true,false); Step++; }
        else if(Step==6 && Time>6.6f){ Select(0); Step++; }
        else if(Step==7 && Time>7.45f){ FScreenshotRequest::RequestScreenshot(TEXT("Return.png"),true,false); Step++; }
        else if(Step==8 && Time>8.25f){ UKismetSystemLibrary::QuitGame(this,PC,EQuitPreference::Quit,false); Step++; }
    }
    const bool ResetView=!bTour && Key(EKeys::R);
    if(ResetView) Select(View);
    if(FilmFrame>=0 && FilmFrame<(bKeeperTour?360:240)){
        FScreenshotRequest::RequestScreenshot(FString::Printf(TEXT("%sJourney%03d.png"),bKeeperTour?TEXT("Bell"):TEXT(""),FilmFrame++),true,false);
    }
    double Yaw=.045*sin(Time*.4);
    double Distance=View==0?534:View==1?254:860;
    FVector Aim(0,0,View==1?151:View==2?154:101);
    if(bKeeper && View!=2){
        Distance=View==1?154:454;
        Aim.Z=View==1?148:88;
        if(View==1){
            // The lifted glove travels toward negative world Y. Share
            // the portrait between it and the face until the arm lowers.
            const float Reach=Close(Age-.48f,1.05f,2.64f,3.76f);
            Aim.Y=-30*Reach;
            Distance+=20*Reach;
            Yaw-=.24*Reach;
        }
    }
    FVector Eye(Distance*cos(Yaw),Distance*sin(Yaw),View==1?166:View==2?182:125);
    if(!bTour && !ResetView){
        double X=0,Y=0;
        PC->GetInputMouseDelta(X,Y);
        const bool Pan=PC->IsInputKeyDown(EKeys::RightMouseButton) || PC->IsInputKeyDown(EKeys::MiddleMouseButton);
        const bool Orbit=!Pan && PC->IsInputKeyDown(EKeys::LeftMouseButton);
        const int Arrow=PC->IsInputKeyDown(EKeys::Right)-PC->IsInputKeyDown(EKeys::Left);
        const double Wheel=PC->GetInputAnalogKeyState(EKeys::MouseWheelAxis);
        const bool WasActive=Inspection.Active;
        const FVector Offset=Eye-Aim;
        // Mouse axes include Unreal's default 0.07 sensitivity.
        Inspection.Move(Offset.Size2D(),Offset.Z,atan2(Offset.Y,Offset.X),
                        Arrow*Delta*.65 + (Orbit ? X*.08 : 0),Orbit ? -Y*.08 : 0,
                        Wheel,Pan ? -X*.012 : 0,Pan ? -Y*.012 : 0);
        if(Inspection.Active){
            if(!WasActive){
                InspectionOrigin=Aim;
                Scenery->SetVisibility(false,true);
            }
            const FRotator Rotation(-FMath::RadiansToDegrees(Inspection.Elevation),
                                    FMath::RadiansToDegrees(Inspection.Azimuth)+180.,0);
            Aim=InspectionOrigin+Rotation.RotateVector(FVector(0,Inspection.Across,Inspection.Above));
            Eye=Aim-Rotation.Vector()*Inspection.Radius;
        }
    }
    Lens->SetActorLocationAndRotation(Eye,(Aim-Eye).Rotation());
    Petals->SetVisibility(bWind);
    if(bWind) for(int I=0;I<72;I++){
        double T=Time+I*3.4;
        double Z=365-fmod(40.*Time+I*65.3,400.);
        double Y=fmod(I*121.7+Time*64.,1180.)-590;
        FVector P(-123.+fmod(I*43.,330)+23*sin(T),Y,Z+12*cos(T*.7));
        Petals->UpdateInstanceTransform(I,FTransform(FRotator(T*97,T*33,T*57),P,FVector(.075,.034,.009)),false,I==71,true);
    }
}

void AGalleryDisplay::DrawHUD()
{
    Super::DrawHUD();
    auto* Mode=GetWorld()->GetAuthGameMode<AGalleryMode>();
    if(!Mode || !Canvas) return;
    const float S=Canvas->SizeX/1440.f;
    const float H=Canvas->SizeY;
    const auto Cream=Dye(0xffedc6);
    const FLinearColor Back(.009f,.022f,.028f,.87f);
    DrawRect(Back,34*S,34*S,310*S,78*S);
    DrawRect(Dye(Gold),34*S,34*S,4*S,78*S);
    DrawText(TEXT("J I N G L I A N S H A N"),Dye(Gold),55*S,46*S,GEngine->GetSmallFont(),1.13f*S);
    DrawText(Mode->View==1?TEXT("Portrait"):Mode->View==2?TEXT("Moon courtyard"):Mode->bKeeper?TEXT("Winter Bell Keeper"):TEXT("Sun Loom traveller"),Cream,54*S,70*S,GEngine->GetLargeFont(),1.1f*S);
    if(!Mode->bTour){
        DrawRect(Back,0,H-88*S,Canvas->SizeX,32*S);
        DrawText(TEXT("Drag   Orbit          Wheel   Zoom          Right or middle drag   Pan          R   Reset view"),
            Cream,40*S,H-80*S,GEngine->GetMediumFont(),1.12f*S);
    }
    DrawRect(Back,0,H-56*S,Canvas->SizeX,56*S);
    DrawText(TEXT("1   Gate          2   Portrait          3   Court          4   Switch traveller          Space   Gesture          Arrows   Orbit          W   Wind          Esc   Back / exit"),
        Cream,40*S,H-38*S,GEngine->GetMediumFont(),1.12f*S);
}
