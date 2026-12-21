# Modeling Notes — Apple MacBook Air 13-inch M4 (`6b28200b19f46361d0db3b15`)

## Accuracy & Honesty Statement
- **Verified Official Dimensions (Apple):** Exactly `304.1 mm (W) × 215.0 mm (D) × 11.3 mm (H closed)`, `1.24 kg`, uniform flat slab profile, 13.6-inch Liquid Retina display with top camera notch, fanless unibody, left-side MagSafe 3 + 2× Thunderbolt 4, right-side 3.5 mm headphone jack, full-height function row with Touch ID corner key, Force Touch trackpad.
- **Estimated Sub-Dimensions:** Base vs lid thickness split (`~7.5 mm / 3.8 mm`), trackpad footprint (`~124 × 80 mm`), keycap pitch, and corner radius (`~12 mm`) are modeling estimates derived from Apple orthographic imagery.

## Geometry Upgrades Over Previous Concept Model
1. Corrected outer chassis from generic `326 × 226 × 13.5 mm` to exact verified **`304.1 × 215.0 × 11.3 mm`** (`0.3041 × 0.2150 × 0.0113 m`).
2. Removed inaccurate side speaker grilles (MacBook Air M4 uses concealed hinge-channel speakers!) and gold trim strips; restored pure **anodized CNC aluminum unibody** + black Magic Keyboard well + **Touch ID key**.
3. Added accurate **MagSafe 3 magnetic slot + 2× Thunderbolt 4 ports** on the left edge, **3.5 mm audio jack** on the right edge, front **thumb scoop**, and **12MP top camera notch** on the display bezel.
4. Preserved clean named lid/bezel/display/notch nodes around hinge pivot so the 3D inspector smoothly animates lid opening/closing!
