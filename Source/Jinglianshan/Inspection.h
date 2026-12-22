#pragma once
#include <algorithm>
#include <cmath>

// Upright camera. Angles in radians, distances in Unreal centimetres.
struct FGalleryInspection
{
    bool Active = false;
    double Azimuth = 0, Elevation = 0, Radius = 0;
    double Across = 0, Above = 0;

    void Reset() { *this = {}; }

    void Move(double Horizontal, double Vertical, double BaseYaw,
              double Turn, double Tilt, double Wheel, double Slide, double Lift)
    {
        if (!(Turn || Tilt || Wheel || Slide || Lift)) return;
        if (!Active) {
            Active = true;
            Azimuth = BaseYaw;
            Elevation = std::atan2(Vertical, Horizontal);
            Radius = std::hypot(Horizontal, Vertical);
        }
        Azimuth = std::remainder(Azimuth + Turn, 6.283185307179586);
        Elevation = std::clamp(Elevation + Tilt, -1.48, 1.48);
        Radius = std::clamp(Radius * std::pow(0.86, Wheel), 48., 1200.);
        Across = std::clamp(Across + Slide * Radius, -110., 110.);
        Above = std::clamp(Above + Lift * Radius, -180., 180.);
    }
};
