# Draw the transparent wardrobe layers in the illustrated portraits' 309px coordinates.
param([string]$AssetRoot = (Join-Path $PSScriptRoot '../../assets/illustrated'))

$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;

public static class StageWardrobe {
    static readonly Color Ink = ColorTranslator.FromHtml("#171522");

    static GraphicsPath PathOf(string commands) {
        var tokens = commands.Split(' ');
        var path = new GraphicsPath();
        var point = new PointF();
        for (int i = 0; i < tokens.Length;) {
            string command = tokens[i++];
            if (command == "Z") { path.CloseFigure(); continue; }
            var target = Point(tokens, ref i);
            if (command == "M") path.StartFigure();
            if (command == "L") path.AddLine(point, target);
            if (command == "C") {
                var second = Point(tokens, ref i);
                var end = Point(tokens, ref i);
                path.AddBezier(point, target, second, end);
                target = end;
            }
            point = target;
        }
        return path;
    }

    static PointF Point(string[] tokens, ref int i) {
        return new PointF(float.Parse(tokens[i++], CultureInfo.InvariantCulture),
                          float.Parse(tokens[i++], CultureInfo.InvariantCulture));
    }

    static Color ColorOf(string hex) { return ColorTranslator.FromHtml(hex); }

    static void Fabric(Graphics g, string path, string light, string shadow) {
        using (var shape = PathOf(path))
        using (var brush = new LinearGradientBrush(shape.GetBounds(), ColorOf(light), ColorOf(shadow), 33))
        using (var pen = new Pen(Ink, 2.6f) { LineJoin = LineJoin.Round }) {
            g.FillPath(brush, shape);
            g.DrawPath(pen, shape);
        }
    }

    static void Detail(Graphics g, string path, string color, float width = 1.35f) {
        using (var shape = PathOf(path))
        using (var pen = new Pen(ColorOf(color), width) { LineJoin = LineJoin.Round, StartCap = LineCap.Round, EndCap = LineCap.Round })
            g.DrawPath(pen, shape);
    }

    static void Dot(Graphics g, float x, float y, float size, string color) {
        using (var brush = new SolidBrush(ColorOf(color))) g.FillEllipse(brush, x, y, size, size);
    }

    static void Save(string directory, string name, Action<Graphics> draw) {
        using (var bitmap = new Bitmap(618, 618, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(bitmap)) {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.ScaleTransform(2, 2);
            draw(g);
            bitmap.Save(System.IO.Path.Combine(directory, name + ".png"), ImageFormat.Png);
        }
    }

    static void Jacket(Graphics g, bool pockets, bool coat) {
        string light = coat ? "#AE4964" : "#4D7898";
        string shadow = coat ? "#57243E" : "#202C54";
        string trim = coat ? "#EDBA9A" : "#AACDDF";
        string leftSleeve = pockets
            ? "M 127 80 C 110 84 105 108 98 121 C 91 134 102 151 116 159 L 129 166 L 141 153 L 126 140 L 131 110 Z"
            : "M 135 66 C 126 68 111 75 105 80 L 99 107 L 94 131 L 96 147 L 119 148 L 125 111 Z";
        string rightSleeve = pockets
            ? "M 179 80 C 194 84 201 103 210 121 C 219 137 208 153 198 162 L 187 164 L 177 152 L 191 138 L 185 110 Z"
            : "M 177 66 C 190 72 200 76 204 85 L 210 113 L 214 143 L 191 151 L 183 112 Z";
        Fabric(g, leftSleeve, light, shadow);
        Fabric(g, rightSleeve, light, shadow);
        if (pockets) {
            Detail(g, "M 103 130 C 108 136 116 138 122 143 M 121 155 L 130 160 M 204 130 L 192 142 M 195 154 L 187 159", trim);
        } else {
            Detail(g, "M 98 137 L 117 138 M 191 139 L 212 135 M 108 92 L 104 124 M 201 96 L 206 123", trim);
        }
        if (coat) {
            Fabric(g, "M 135 66 L 151 80 L 152 140 L 143 184 L 136 229 C 116 225 100 218 89 216 L 113 148 L 116 102 Z", light, shadow);
            Fabric(g, "M 176 65 L 163 81 L 160 123 L 169 182 L 185 228 C 201 224 211 220 220 212 L 197 145 L 192 101 Z", light, shadow);
            Detail(g, "M 136 73 L 126 96 L 139 102 L 132 115 L 149 137 M 175 72 L 186 96 L 173 102 L 180 115 L 164 138 M 108 190 L 132 196 M 179 195 L 204 186", trim, 1.8f);
            Detail(g, "M 118 156 L 105 201 M 191 156 L 205 200 M 101 212 L 133 221 M 185 220 L 214 211", "#C0677B");
            foreach (int y in new[] { 128, 141, 154, 167 }) { Dot(g, 142, y, 3.4f, trim); Dot(g, 166, y, 3.4f, trim); }
        } else {
            string leftPanel = pockets
                ? "M 135 72 L 150 83 L 153 158 L 117 163 L 116 106 Z"
                : "M 135 66 L 150 82 L 153 152 L 116 156 L 117 102 Z";
            string rightPanel = pockets
                ? "M 176 72 L 164 83 L 162 158 L 194 163 L 194 106 Z"
                : "M 176 66 L 164 82 L 162 151 L 193 156 L 193 103 Z";
            Fabric(g, leftPanel, light, shadow);
            Fabric(g, rightPanel, light, shadow);
            Detail(g, "M 136 70 L 127 89 L 139 95 L 133 102 L 149 124 M 174 71 L 183 89 L 172 96 L 178 102 L 164 125 M 122 143 L 143 143 M 170 143 L 187 144", trim);
            for (int i = 0; i < 18; i++) {
                float y = 92 + 3 * i;
                Dot(g, 120 + (i * 7) % 22, y, i % 4 == 0 ? 2.5f : 1.35f, trim);
                Dot(g, 168 + (i * 11) % 20, y, i % 4 == 0 ? 2.5f : 1.35f, "#E8F3FF");
            }
        }
    }

    static void Pants(Graphics g, bool pockets, bool track) {
        string light = track ? "#294A44" : "#6E5B46";
        string shadow = track ? "#162D2B" : "#3E3036";
        var outline = pockets
            ? "M 129 163 C 140 168 146 160 155 159 C 170 157 177 158 188 165 L 197 247 L 203 279 L 173 283 L 155 204 L 138 284 L 105 281 L 117 228 Z"
            : "M 124 146 L 152 131 L 175 130 L 187 146 L 193 222 L 201 280 L 171 282 L 155 193 L 138 282 L 105 280 L 116 215 Z";
        Fabric(g, outline, light, shadow);
        if (track) {
            Detail(g, "M 130 172 L 122 221 L 110 276 M 184 172 L 190 221 L 198 276", "#D7E3D5", 3);
            Detail(g, "M 135 172 L 127 222 L 116 276 M 179 172 L 185 222 L 192 276", "#77B7AC", 1.6f);
        } else {
            Detail(g, "M 141 166 L 132 221 L 125 274 M 170 164 L 181 222 L 187 274", "#B58C65");
            Detail(g, "M 149 167 L 148 187 L 156 192 M 110 274 L 138 275 M 172 275 L 198 274", "#2B2530");
        }
    }

    static void Shoes(Graphics g, bool boots) {
        string light = boots ? "#4C4755" : "#AF485B";
        string shadow = boots ? "#24232D" : "#662440";
        string accent = boots ? "#D3A46B" : "#F7CFC6";
        int collar = boots ? 267 : 274;
        Fabric(g, "M 110 " + collar + " L 134 " + collar + " L 137 282 C 138 288 142 292 142 301 L 140 305 C 130 307 105 307 97 305 L 95 299 C 95 292 103 287 108 285 Z", light, shadow);
        Fabric(g, "M 174 " + collar + " L 198 " + collar + " L 201 283 C 206 286 217 291 217 299 L 215 305 C 205 307 182 307 172 305 L 169 299 C 169 292 171 285 172 282 Z", light, shadow);
        Detail(g, "M 100 299 L 135 299 M 175 299 L 212 299", boots ? "#191921" : "#EEDDD6", 3);
        Detail(g, "M 112 282 L 128 283 M 109 285 L 125 287 M 106 289 L 121 291 M 181 282 L 197 281 M 183 286 L 200 284 M 186 290 L 204 288", accent, 1.5f);
        if (boots) {
            Detail(g, "M 113 273 L 130 273 M 175 273 L 195 273 M 132 276 L 135 294 M 177 276 L 174 294", accent, 1.6f);
            Dot(g, 126, 275, 4, accent); Dot(g, 179, 275, 4, accent);
        } else {
            Detail(g, "M 100 294 C 109 293 112 296 119 297 M 189 297 C 199 294 206 293 213 296", "#F3A8A0");
        }
    }

    static Color Skin(Bitmap sprite, bool pockets) {
        var samples = new List<Color>();
        int center = pockets ? 135 : 111;
        int start = pockets ? 150 : 151;
        for (int x = center - 6; x <= center + 6; x++) {
            for (int y = start; y < start + 26; y++) {
                var pixel = sprite.GetPixel(x, y);
                if (pixel.R - pixel.G > 10 && pixel.G - pixel.B > 5 && pixel.R - pixel.B > 26)
                    samples.Add(pixel);
            }
        }
        if (samples.Count == 0) return sprite.GetPixel(155, 48);
        samples.Sort((first, second) => first.GetBrightness().CompareTo(second.GetBrightness()));
        return samples[samples.Count * 2 / 3];
    }

    static string Shade(Color color, double scale) {
        return ColorTranslator.ToHtml(Color.FromArgb((int)(color.R * scale), (int)(color.G * scale), (int)(color.B * scale)));
    }

    static void NewTop(Graphics g, string style, bool pockets) {
        if (style == "poncho") {
            Fabric(g, "M 136 65 L 153 80 L 175 65 C 197 76 217 96 227 126 L 216 151 L 191 144 L 178 174 L 155 184 L 131 171 L 115 145 L 89 152 L 82 130 C 93 99 113 77 136 65 Z", "#E4AD77", "#9D4B52");
            Detail(g, "M 91 128 L 113 120 L 133 145 L 155 159 L 178 145 L 200 120 L 219 129 M 89 139 L 113 132 L 130 157 L 155 174 L 182 158 L 198 132 L 220 140", "#F8DEA6", 3);
            Detail(g, "M 134 70 L 154 92 L 178 69 M 146 108 L 155 99 L 165 108 L 155 118 Z", "#772E43", 2);
            return;
        }

        string collar = pockets ? "M 132 75" : "M 133 64";
        string left = pockets ? "C 114 80 106 101 97 118 C 90 133 100 150 122 164 L 138 151 L 126 139"
                              : "C 119 68 108 75 103 82 L 94 133 L 96 147 L 118 149 L 124 111";
        string right = pockets ? "L 182 142 L 190 164 C 210 151 220 135 213 119 C 203 100 200 84 177 75"
                               : "L 190 149 L 213 146 L 210 125 L 202 84 C 196 74 187 69 176 64";
        string standard = collar + " " + left + " L 118 158 L 191 158 " + right + " L 165 76 L 145 76 Z";
        switch (style) {
            case "hoodie":
                Fabric(g, standard, "#9D8CC7", "#4F4A74");
                Fabric(g, "M 130 72 L 140 61 C 144 79 164 81 172 61 L 180 72 L 168 91 L 145 91 Z", "#C2B2EB", "#635880");
                Detail(g, "M 145 92 L 143 117 M 166 92 L 169 117 M 141 128 L 135 146 L 174 146 L 169 128 Z M 121 151 L 189 151", "#DACDF4", 2);
                break;
            case "varsity":
                Fabric(g, standard, "#E1D4B8", "#AB9272");
                Fabric(g, "M 128 77 L 140 68 L 155 83 L 172 68 L 185 77 L 193 150 L 188 160 L 121 160 L 116 150 Z", "#426D59", "#173A3A");
                Detail(g, "M 120 151 L 190 151 M 122 156 L 188 156 M 154 85 L 154 150 M 101 141 L 119 142 M 191 142 L 211 139", "#E8CA91", 2);
                Detail(g, "M 167 97 L 171 109 L 176 97 L 180 109 L 184 97", "#FFE2A5", 2.3f);
                break;
            case "tux":
                Fabric(g, standard, "#4E4962", "#222235");
                Fabric(g, "M 140 73 L 169 73 L 163 130 L 147 130 Z", "#FFF5D8", "#CEBFA7");
                Fabric(g, "M 133 72 L 151 119 L 140 112 L 130 96 Z M 177 72 L 158 119 L 170 112 L 181 96 Z", "#777082", "#302D49");
                Fabric(g, "M 145 78 L 154 82 L 164 78 L 164 88 L 154 85 L 145 88 Z", "#574C64", "#1F1A27");
                Detail(g, "M 124 131 L 139 131 M 169 131 L 185 131 M 176 104 L 183 101", "#DEBD91", 1.8f);
                Dot(g, 152, 133, 5, "#D9B890");
                break;
            case "moto":
                Fabric(g, standard, "#735447", "#322633");
                Fabric(g, "M 130 79 L 146 93 L 133 112 L 121 100 Z M 177 77 L 156 98 L 174 106 L 186 90 Z", "#9A6B54", "#573443");
                Detail(g, "M 178 85 L 159 109 L 143 151 M 122 129 L 139 117 M 171 121 L 187 131 M 121 151 L 188 151", "#E8AB72", 2.4f);
                for (int i = 0; i < 6; i++) { Dot(g, 110 + i * 3, 86 - i, 2, "#F4D2A6"); Dot(g, 182 + i * 3, 82 + i, 2, "#F4D2A6"); }
                break;
            case "puffer":
                Fabric(g, "M 131 66 L 152 78 L 178 65 C 199 68 216 93 218 118 L 223 146 L 209 161 L 194 154 L 185 169 L 125 169 L 114 156 L 96 160 L 86 147 L 90 115 C 95 91 105 73 131 66 Z", "#85D6CF", "#326D7F");
                Fabric(g, "M 129 69 L 141 59 L 154 69 L 168 61 L 180 70 L 164 87 L 145 87 Z", "#ADFFF2", "#529DA0");
                Detail(g, "M 154 88 L 154 162 M 104 94 C 130 107 178 108 205 94 M 97 113 C 125 127 191 127 212 113 M 92 136 C 121 148 192 148 216 135", "#C7F6E7", 2.3f);
                break;
            case "trench":
                Fabric(g, standard, "#C2A36D", "#66534D");
                Fabric(g, "M 128 74 L 145 78 L 155 98 L 166 78 L 181 74 L 192 151 L 207 244 C 176 254 133 251 102 243 L 117 147 Z", "#E1BE84", "#88604B");
                Detail(g, "M 128 76 L 125 104 L 145 109 L 154 130 L 166 105 L 184 99 L 179 77 M 155 130 L 158 244 M 120 153 L 190 153 M 118 160 L 192 160 M 125 185 L 138 175 M 171 175 L 184 184", "#F7DCA0", 2.2f);
                Fabric(g, "M 146 151 L 164 151 L 164 163 L 146 163 Z", "#BF8759", "#68452D");
                break;
            case "jersey":
                Fabric(g, standard, "#DC7549", "#A33150");
                Fabric(g, "M 129 77 L 147 73 L 154 88 L 164 73 L 182 78 L 200 104 L 188 113 L 185 153 L 123 153 L 119 113 L 107 103 Z", "#374C9B", "#242A5A");
                Detail(g, "M 128 84 L 116 101 M 179 84 L 192 102 M 138 78 L 154 96 L 169 78 M 122 145 L 186 145", "#FFC886", 2.5f);
                Detail(g, "M 141 110 L 151 110 L 143 130 M 155 110 L 168 110 L 160 130", "#F8EDD9", 3);
                break;
        }
    }

    static void NewBottom(Graphics g, string style, bool pockets) {
        int waist = pockets ? 159 : 126;
        string top = "M 128 " + waist + " L 184 " + waist + " ";
        switch (style) {
            case "cargo":
                Fabric(g, top + "L 197 214 L 202 282 L 169 285 L 155 201 L 139 284 L 104 282 L 109 221 Z", "#827F50", "#39473F");
                Fabric(g, "M 111 192 L 136 196 L 130 227 L 106 223 Z M 174 196 L 196 192 L 202 223 L 180 228 Z", "#A09966", "#51563C");
                Detail(g, "M 111 200 L 135 205 M 175 204 L 198 200 M 113 271 L 137 272 M 172 273 L 197 272", "#C5B77C", 1.8f);
                break;
            case "flare":
                Fabric(g, top + "L 192 219 C 194 244 202 265 213 286 L 174 287 L 155 195 L 139 286 L 97 286 C 108 264 117 240 118 217 Z", "#6375A0", "#31385D");
                Detail(g, "M 132 163 L 126 217 C 124 242 115 266 108 282 M 176 163 L 183 217 C 188 245 196 274 203 282", "#B6AED2", 1.8f);
                break;
            case "shorts":
                Fabric(g, top + "L 188 217 L 199 282 L 171 283 L 155 203 L 140 283 L 108 281 L 115 220 Z", "#3C365A", "#1D2034");
                Fabric(g, top + "L 194 205 L 161 211 L 155 197 L 148 211 L 114 205 Z", "#CC6F43", "#83334F");
                Detail(g, "M 117 199 L 144 204 M 165 203 L 192 198 M 129 174 L 123 195 M 183 173 L 186 194", "#FFD6A3", 2);
                break;
            case "kilt":
                Fabric(g, top + "L 187 230 L 201 283 L 170 282 L 154 207 L 140 283 L 106 282 L 119 221 Z", "#4B3D59", "#222131");
                Fabric(g, top + "L 208 218 C 185 229 124 229 100 218 Z", "#B44F56", "#6E2C52");
                Detail(g, "M 108 202 L 201 202 M 109 194 L 197 194 M 116 185 L 192 185 M 133 178 L 120 220 M 148 178 L 141 225 M 168 178 L 174 225 M 182 178 L 194 219", "#E2A980", 1.4f);
                break;
            case "wide":
                Fabric(g, top + "L 194 193 L 211 286 L 169 286 L 154 208 L 141 286 L 97 286 L 112 199 Z", "#D5C2A3", "#78647C");
                Detail(g, "M 135 168 L 124 218 L 115 280 M 174 166 L 189 225 L 197 280 M 143 170 L 150 186 L 159 186", "#F6DEB0", 2);
                break;
            case "joggers":
                Fabric(g, top + "L 193 195 C 197 224 196 245 201 273 L 196 285 L 173 285 L 169 270 L 154 202 L 141 274 L 136 285 L 109 285 L 104 274 C 108 250 109 219 113 197 Z", "#8A709E", "#382D59");
                Detail(g, "M 110 275 L 139 275 M 170 273 L 199 273 M 148 165 C 152 176 154 176 158 165 M 130 176 L 124 195 M 179 173 L 186 193", "#D5A8EB", 2);
                break;
        }
    }

    static void NewShoes(Graphics g, string style) {
        var shape = style == "cowboy" ? "M 109 260 L 134 260 L 140 286 L 143 300 L 135 305 L 93 305 L 96 298 L 106 289 Z"
            : style == "heels" ? "M 109 280 L 132 279 L 139 291 L 141 306 L 135 306 L 132 298 L 119 306 L 94 306 L 96 299 Z"
            : "M 109 278 L 132 278 L 138 286 C 147 295 142 306 133 306 L 96 306 L 93 300 C 94 290 106 287 109 278 Z";
        string light = "#9B7252", shadow = "#483245", trim = "#F2CF9B";
        switch (style) {
            case "loafers": light = "#753E4B"; shadow = "#341F35"; break;
            case "heels": light = "#F1A3BD"; shadow = "#963D70"; trim = "#FFE1EA"; break;
            case "runners": light = "#ADD76A"; shadow = "#326A61"; trim = "#F3FFD6"; break;
            case "platforms": light = "#BEB8DB"; shadow = "#515072"; trim = "#EAE4FF"; break;
        }
        foreach (bool mirror in new[] { false, true }) {
            var state = g.Save();
            if (mirror) { g.TranslateTransform(311, 0); g.ScaleTransform(-1, 1); }
            Fabric(g, shape, light, shadow);
            if (style == "loafers") Detail(g, "M 100 297 C 109 289 122 288 131 291 M 110 285 L 132 287 M 116 284 L 125 285", trim, 2.1f);
            if (style == "heels") Detail(g, "M 102 299 L 124 297 L 132 283 M 111 281 L 130 280", trim, 2.2f);
            if (style == "runners") Detail(g, "M 97 300 C 108 302 133 302 141 297 M 105 295 L 117 287 L 126 294 L 134 288 M 112 283 L 127 284", trim, 2.3f);
            if (style == "platforms") Detail(g, "M 96 300 L 140 300 M 101 303 L 137 303 M 113 284 L 129 284 M 111 289 L 127 289 M 109 294 L 126 294", trim, 2.2f);
            if (style == "cowboy") Detail(g, "M 111 265 L 120 271 L 130 265 M 113 272 L 120 277 L 130 271 M 121 280 L 121 287 M 99 300 L 139 300", trim, 1.8f);
            g.Restore(state);
        }
    }

    static void Sleeveless(Graphics g, Bitmap sprite, bool pockets) {
        // Restore the plain backdrop just around the old jacket outline before drawing the bare arms.
        var clear = pockets
            ? "M 131 77 L 142 78 L 167 79 L 178 77 C 204 79 216 105 219 125 C 219 146 208 157 198 161 L 180 154 L 132 154 L 118 161 C 104 158 93 143 92 126 C 96 107 101 84 131 77 Z"
            : "M 130 67 L 145 71 L 170 71 L 182 65 L 208 78 L 220 146 L 190 151 L 179 156 L 130 155 L 116 148 L 92 147 L 96 79 Z";
        using (var area = PathOf(clear)) {
            var state = g.Save();
            g.SetClip(area);
            for (int y = 64; y < 164; y++) {
                using (var background = new SolidBrush(sprite.GetPixel(74, y))) g.FillRectangle(background, 91, y, 131, 1);
            }
            g.Restore(state);
        }
        var skin = Skin(sprite, pockets);
        string light = Shade(skin, 1);
        string shadow = Shade(skin, .76);
        string mid = Shade(skin, .9);
        if (pockets) {
            Fabric(g, "M 132 80 C 119 83 112 92 109 109 L 102 127 C 100 139 114 150 129 160 L 141 151 L 119 131 L 130 109 Z", light, shadow);
            Fabric(g, "M 176 80 C 190 84 197 95 200 110 L 208 126 C 212 139 198 151 188 160 L 177 152 L 192 132 L 181 107 Z", mid, shadow);
        } else {
            Fabric(g, "M 135 70 C 117 74 112 82 109 101 L 101 137 L 103 155 L 116 155 L 122 132 L 131 106 Z", light, shadow);
            Fabric(g, "M 176 69 C 192 74 197 82 200 101 L 207 135 L 207 155 L 193 155 L 189 132 L 180 106 Z", mid, shadow);
            Detail(g, "M 118 98 L 115 110 M 195 100 L 198 114", shadow);
        }
        Fabric(g, "M 132 75 L 142 75 C 145 88 163 91 170 75 L 179 75 C 175 92 177 104 183 111 L 181 145 C 165 150 143 151 127 145 L 127 112 C 134 106 137 89 132 75 Z", "#694E91", "#271D46");
        Detail(g, "M 137 77 C 140 95 168 98 176 77 M 130 116 L 133 142 M 179 116 L 176 143 M 128 143 C 146 147 164 147 181 143", "#CAACF1", 1.8f);
        Detail(g, "M 146 117 L 154 105 L 162 115 L 154 127 L 146 117 Z M 151 118 L 158 113", "#F5D7A6", 1.7f);
    }

    public static void Build(string root) {
        string directory = System.IO.Path.Combine(root, "wardrobe");
        Directory.CreateDirectory(directory);
        foreach (string pose in new[] { "relaxed", "pockets" }) {
            bool pockets = pose == "pockets";
            Save(directory, pose + "-crystal", g => Jacket(g, pockets, false));
            Save(directory, pose + "-long-coat", g => Jacket(g, pockets, true));
            Save(directory, pose + "-tailored", g => Pants(g, pockets, false));
            Save(directory, pose + "-track", g => Pants(g, pockets, true));
            foreach (string top in new[] { "hoodie", "varsity", "tux", "moto", "puffer", "poncho", "trench", "jersey" })
                Save(directory, pose + "-" + top, g => NewTop(g, top, pockets));
            foreach (string bottom in new[] { "cargo", "flare", "shorts", "kilt", "wide", "joggers" })
                Save(directory, pose + "-" + bottom, g => NewBottom(g, bottom, pockets));
        }
        Save(directory, "high-tops", g => Shoes(g, false));
        Save(directory, "boots", g => Shoes(g, true));
        foreach (string shoe in new[] { "loafers", "heels", "runners", "platforms", "cowboy" })
            Save(directory, shoe, g => NewShoes(g, shoe));
        foreach (string file in Directory.GetFiles(root, "*-plum*.jpg")) {
            string name = System.IO.Path.GetFileNameWithoutExtension(file);
            bool pockets = name.StartsWith("black-woman-") || name.StartsWith("middle-eastern-") || name.StartsWith("white-") || name.StartsWith("latino-man-");
            using (var sprite = new Bitmap(file)) Save(directory, name + "-sleeveless", g => Sleeveless(g, sprite, pockets));
        }
    }
}
'@

[StageWardrobe]::Build((Resolve-Path -LiteralPath $AssetRoot).Path)
