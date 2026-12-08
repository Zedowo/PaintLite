export function createRaster(artWidth, artHeight, pixels){

    function squareBrush(x, y, brushSize, color, currTool){
        var xCord = x - Math.floor(brushSize / 2);
        var yCord = y - Math.floor(brushSize / 2);

        var currentColor = color;
        if (currTool.value === "eraser") currentColor = [255, 255, 255, 255];

        for (var i = 0; i < brushSize; i++){
            for (var j = 0; j < brushSize; j++){
                setPixel(xCord + j, yCord + i, currentColor);
            }
        }
    }

    function setPixel (x, y, color){
        // check if oob of current fixed drawing space size
        if (x < 0 || x >= artWidth  || y < 0 || y >= artHeight) return;

        if (color === undefined) color = [255, 0, 255, 255];
        //console.log(color[0], color[1], color[2], color[3]);

        var index = (y * artWidth + x) * 4;
        pixels[index] = color[0];
        pixels[index+1] = color[1];
        pixels[index+2] = color[2];
        pixels[index+3] = color[3];
    }

    return {squareBrush, setPixel};
}