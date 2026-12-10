export function createRaster(artWidth, artHeight, pixels){

    function squareBrush(x, y, brushSize, color, currTool){
        var xCord = x - Math.floor(brushSize / 2);
        var yCord = y - Math.floor(brushSize / 2);

        var currentColor = color;
        if (currTool.value === "eraser") { currentColor = [255, 255, 255, 255]; }

        for (var i = 0; i < brushSize; i++){
            for (var j = 0; j < brushSize; j++){
                setPixel(xCord + j, yCord + i, currentColor);
            }
        }
    }

    function setPixel (x, y, color){
        // check if oob of current fixed drawing space size
        if (x < 0 || x >= artWidth  || y < 0 || y >= artHeight) { return; }

        if (color === undefined) color = [255, 0, 255, 255];
        //console.log(color[0], color[1], color[2], color[3]);

        var index = (y * artWidth + x) * 4;
        pixels[index] = color[0];
        pixels[index+1] = color[1];
        pixels[index+2] = color[2];
        pixels[index+3] = color[3];
    }

    // true + false statements added to return to signify if changes were made
    function bucketFill(startX, startY, color){
        if (startX < 0 || startX >= artWidth ||
            startY < 0 || startY >= artHeight) { return false; }

        var startIndex = (startY * artWidth + startX) * 4;
        // current pixel we're on
        var targetColor = [
            pixels[startIndex],
            pixels[startIndex+1],
            pixels[startIndex+2],
            pixels[startIndex+3]
        ];
        // var fillColor = [255, 0, 255, 255] // CHANGE LATER WHEN YOU DO OTHER COLORS
        var spotsLeft = [];

        // clicked color is already fill color, just return
        if (targetColor[0] === color[0] &&
            targetColor[1] === color[1] &&
            targetColor[2] === color[2] &&
            targetColor[3] === color[3]) {
            return false;
        }

        addPixel(startX, startY);

        while (spotsLeft.length > 0){ // go through all possible spots for fill bucket
            var cords = spotsLeft.pop();
            var x = cords[0];
            var y = cords[1];

            addPixel(x+1, y);
            addPixel(x-1, y);
            addPixel(x, y+1);
            addPixel(x, y-1);
        }

        return true;

        function addPixel(x, y){
            if (x < 0 || x >= artWidth ||
                y < 0 || y >= artHeight) { return; }

            var index = (y * artWidth + x) * 4;

            // needs to equal the beginning color we started with, otherwise return
            if (!(pixels[index] === targetColor[0] &&
                pixels[index+1] === targetColor[1] &&
                pixels[index+2] === targetColor[2] &&
                pixels[index+3] === targetColor[3])) { return; }

            setPixel(x, y, color);
            spotsLeft.push([x, y]);
        }
    }

    return {squareBrush, setPixel, bucketFill};
}