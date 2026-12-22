#include "../Source/Jinglianshan/Inspection.h"
#include <cassert>
#include <cstdio>

int main()
{
    FGalleryInspection Camera;
    for(double Distance : {534.,454.,254.,154.,860.}){
        auto Input=[&](double Turn,double Tilt,double Wheel,double Pan,double Lift){
            Camera.Move(Distance,15,.01,Turn,Tilt,Wheel,Pan,Lift);
        };
        Input(0,0,0,0,0);
        assert(!Camera.Active);
        Input(3.14,.5,0,0,0);
        assert(Camera.Active && std::cos(Camera.Azimuth)<-.99 && Camera.Elevation>.5);
        const double Rear=Camera.Azimuth, Original=Camera.Radius;
        Camera.Move(140,30,.6,0,0,0,0,0);
        assert(Camera.Azimuth==Rear && Camera.Radius==Original);
        Input(3.143185307179586,-.5,1,.1,-.1);
        assert(std::abs(Camera.Azimuth-.01)<1e-8 && Camera.Radius<Original);
        assert(Camera.Across>0 && Camera.Above<0);
        Input(0,0,-1,0,0);
        assert(std::abs(Camera.Radius-Original)<1e-8);
        Input(0,100,200,20,-20);
        assert(Camera.Elevation==1.48 && Camera.Radius==48 && Camera.Across==110 && Camera.Above==-180);
        Input(0,-100,-200,-20,20);
        assert(Camera.Elevation==-1.48 && Camera.Radius==1200 && Camera.Across==-110 && Camera.Above==180);
        Camera.Reset();
        assert(!Camera.Active && Camera.Across==0 && Camera.Above==0 && Camera.Radius==0);
    }
    std::puts("Five visitor/view combinations passed");
}
