#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Inspection.h"
#include "Gallery.generated.h"

UCLASS()
class AGalleryMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AGalleryMode();
    virtual void BeginPlay() override;
    virtual void Tick(float Delta) override;
    void Select(int32 Index);
    int32 View = 0;
    float Time = 0;
    FGalleryInspection Inspection;
    FVector InspectionOrigin;
    UPROPERTY() TObjectPtr<class USceneComponent> Scenery;
    float LastBow = -10;
    bool bWind = true;
    bool bKeeper = false;
    bool bKeeperTour = false;
    UPROPERTY() TObjectPtr<class USkeletalMesh> IceCostume;
    UPROPERTY() TObjectPtr<class UAnimSequence> Frost;
    UPROPERTY() TObjectPtr<class USoundWave> Chimes;
    UPROPERTY() TObjectPtr<class UAudioComponent> Player;
    bool bTour = false;
    int32 Step = 0;
    int32 FilmFrame = -1;
    UPROPERTY() TObjectPtr<class ACameraActor> Lens;
    UPROPERTY() TObjectPtr<class USkeletalMeshComponent> Visitor;
    UPROPERTY() TObjectPtr<class UAnimSequence> Greeting;
    UPROPERTY() TObjectPtr<class UInstancedStaticMeshComponent> Petals;
    UPROPERTY() TObjectPtr<class UStaticMesh> Box;
    UPROPERTY() TObjectPtr<class UStaticMesh> Round;
    UPROPERTY() TObjectPtr<class UStaticMesh> Orb;
    UPROPERTY() TObjectPtr<class UMaterialInterface> Paint;
    UPROPERTY() TObjectPtr<class USkeletalMesh> Costume;
    UPROPERTY() TObjectPtr<class UMaterialInterface> Glow;
};

UCLASS()
class AGalleryDisplay : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};
