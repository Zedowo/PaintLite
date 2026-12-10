"use strict";
import {createRenderer} from "./render.js";
import {createRaster} from "./raster.js";
import {createVector} from "./vector.js";

function main() {
    // Get A WebGL context
    var canvas = document.querySelector("#c");

    // check if mouse is dragging
    var isDragging = false;

    var brushSize = 10;
    var slider = document.getElementById("myRange");
    var output = document.getElementById("demo");
    output.innerHTML = slider.value; // Display the default slider value
    brushSize = Number(slider.value); // parse, can return string

    slider.oninput = function() {
        output.innerHTML = this.value;
        brushSize = Number(slider.value);
    }

    var prevX = null;
    var prevY = null;

    // for manipulating rectangle vector
    var activeRectangle = null;
    var rectangleStartX = null;
    var rectangleStartY = null;
    var rectanglePrevState = null; // for undo / redo

    // for select + move rectangle
    var selectedRectangle = null;
    var movingRectangle = null; // identifies which one is actively moving, otherwise we need to check with isDragging + selectedRectangle together
    var movePrevState = null

    var startMoveX = 0;
    var startMoveY = 0;
    var moveDisplaceX = 0;
    var moveDisplaceY = 0;

    // fixed-size pixel array test
    var artWidth = 512;
    var artHeight = 512;
    var pixels = new Uint8Array(artWidth * artHeight * 4);
    pixels.fill(255);

    // initialize render + raster
    var renderer = createRenderer(canvas, artWidth, artHeight, pixels);
    if (!renderer) { return; }

    var raster = createRaster(artWidth, artHeight, pixels);
    var vector = createVector();

    var undoHistory = [];
    var redoHistory = [];
    var limit = 20;

    // ---

    var clearButton = document.getElementById("clear-canvas");
    var undoButton = document.getElementById("undo");
    var redoButton = document.getElementById("redo");
    var currTool = document.getElementById("tool");
    var colorPick = document.getElementById("brushColor");
    var color = convertHexToRGB(colorPick.value);


    // -- functions --

    // from stackOverFlow (refer to references)
    function convertHexToRGB(val){
        var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(val);
        return result ? [
            parseInt(result[1], 16),
            parseInt(result[2], 16),
            parseInt(result[3], 16),
            255
        ] : null;
    }

    function changeColor(){
        color = convertHexToRGB(colorPick.value);
    }

    function getCanvasPosition(event){ //reused between brush and bucket
        var rectangle = canvas.getBoundingClientRect();
        var xDisplace = event.clientX - rectangle.left;
        var yDisplace = event.clientY - rectangle.top;
        var x = Math.floor((canvas.width / rectangle.width) * xDisplace); // pointer position; floor to round to whole number
        var y = Math.floor((canvas.height / rectangle.height) * yDisplace);

        return [x, y];
    }

    function paint(event){
        var point = getCanvasPosition(event);
        var x = point[0];
        var y = point[1];

        if (prevX === null || prevY === null) { raster.squareBrush(x, y, brushSize, color, currTool); } // draw if no point to connect to
        else{
            var dx = x - prevX;
            var dy = y - prevY;
            var numSteps = Math.max(Math.abs(dx), Math.abs(dy));

            if (numSteps === 0) { raster.squareBrush(x, y, brushSize, color, currTool); } // no movement
            else {
                for (var step = 1; step <= numSteps; step++) {
                    var currProgress = step / numSteps;
                    var brushX = Math.round(prevX + (dx * currProgress)); // interpolation
                    var brushY = Math.round(prevY + (dy * currProgress));

                    raster.squareBrush(brushX, brushY, brushSize, color, currTool);

                }
            }
        }

        prevX = x;
        prevY = y;
        renderer.uploadPixels(pixels);
        renderer.draw(vector.shapes, selectedRectangle); // renderer needs to draw the renderer artwork AND the vector shapes above it
    }

    function bucketFill(startX, startY){
        var beforeState = getState();
        var didChange = raster.bucketFill(startX, startY, color);

        // if something did change, save previous state
        if (didChange === false) { return; }
        else { saveHistory(beforeState); }

        renderer.uploadPixels(pixels);
        renderer.draw(vector.shapes, selectedRectangle);
    }

    function clearCanvas(){
        saveHistory();

        pixels.fill(255);
        vector.shapes.length = 0;

        isDragging = false;
        prevX = null
        prevY = null;
        selectedRectangle = null;

        renderer.uploadPixels(pixels);
        renderer.draw(vector.shapes, selectedRectangle);
    }

    // -- history / state functions --

    // optional argument for state to help with moving bucketFill to raster
    function saveHistory(state){
        if (state === undefined) { undoHistory.push(getState()); }
        else { undoHistory.push(state); }

        if (undoHistory.length > limit) { undoHistory.shift(); } // as name implies, shifts over array
        redoHistory.length = 0; // starting a difference branch of history
    }

    function undo(){
        if (undoHistory.length === 0) { return; }

        redoHistory.push(getState());

        var state = undoHistory.pop(); // grab previous state
        pixels.set(state.pixels);
        vector.restoreState(state.shapes);

        prevX = null
        prevY = null;
        selectedRectangle = null;

        renderer.uploadPixels(pixels);
        renderer.draw(vector.shapes, selectedRectangle);
    }

    function redo(){
        if (redoHistory.length === 0) { return; }
        undoHistory.push(getState());

        var state = redoHistory.pop(); // grab previous state
        pixels.set(state.pixels);
        vector.restoreState(state.shapes);

        prevX = null
        prevY = null;
        selectedRectangle = null;

        renderer.uploadPixels(pixels);
        renderer.draw(vector.shapes, selectedRectangle);
    }

    function getState(){
        return{
            pixels: pixels.slice(),
            shapes: vector.saveShapeState()
        }
    }

    // -- events --

    function updateMovingRectangle(event){
        var point = getCanvasPosition(event);

        // note: offset maintains the point where we initially grabbed the rectangle
        // otherwise, rectangle would just be moved to where pointer is
        // if: initial rectangle x = 100, pointer x = 150, and pointer moves to 200
        // we move rectangle by 50, NOT by 100
        movingRectangle.x = point[0] - moveDisplaceX;
        movingRectangle.y = point[1] - moveDisplaceY;
    }

    function pointerDownEvent(event){
        if (event.button === 2) { return; } // prevent right click

        // note: set selectedRectangle to null at the start of using another tool
        // reference needs to be maintained between the different events
        if (currTool.value !== "select") { selectedRectangle = null; }

        if (currTool.value === "brush" || currTool.value === "eraser"){
            saveHistory();

            isDragging = true;
            prevX = null; // reset stroke
            prevY = null;

            canvas.setPointerCapture(event.pointerId);
            paint(event);
        }

        else if (currTool.value === "bucket"){
            var point = getCanvasPosition(event);
            var x = point[0];
            var y = point[1];

            bucketFill(x, y);
        }

        else if (currTool.value === "rectangle"){
            var point = getCanvasPosition(event);
            rectangleStartX = point[0];
            rectangleStartY = point[1];
            rectanglePrevState = getState(); // save between different rectangles
            activeRectangle = vector.addRectangle(rectangleStartX, rectangleStartY, color);

            isDragging = true;
            canvas.setPointerCapture(event.pointerId); // browser keeps sending events from pointer to canvas (even if it moves outside bounds)

            renderer.draw(vector.shapes, selectedRectangle);
        }

        else if (currTool.value === "select"){
            var point = getCanvasPosition(event);
            selectedRectangle = vector.findTopRectangle(point[0], point[1]);

            if (selectedRectangle !== null){
                movingRectangle = selectedRectangle;
                movePrevState = getState();

                startMoveX = movingRectangle.x;
                startMoveY = movingRectangle.y;
                moveDisplaceX = point[0] - startMoveX;
                moveDisplaceY = point[1] - startMoveY;

                isDragging = true;
                canvas.setPointerCapture(event.pointerId);
            }

            renderer.draw(vector.shapes, selectedRectangle);
        }

    }

    function pointerMoveEvent(event){
        if (!isDragging) { return; }

        if (movingRectangle !== null){
            updateMovingRectangle(event);
            renderer.draw(vector.shapes, selectedRectangle);
            return;
        }

        if (activeRectangle !== null){
            var point = getCanvasPosition(event);
            vector.updateRectangle(activeRectangle, rectangleStartX, rectangleStartY, point[0], point[1]);

            renderer.draw(vector.shapes, selectedRectangle);
        }
        else { paint(event); }
    }

    function pointerUpEvent(event){
        isDragging = false;
        prevX = null; // reset stroke
        prevY = null;

        if (movingRectangle !== null){
            updateMovingRectangle(event);

            if (movingRectangle.x !== startMoveX || movingRectangle.y !== startMoveY ) { saveHistory(movePrevState); } // don't save if nothing changed

            movingRectangle = null;
            movePrevState = null;

            renderer.draw(vector.shapes, selectedRectangle);

            return;
        }

        if (activeRectangle !== null){
            var point = getCanvasPosition(event);
            vector.updateRectangle(activeRectangle, rectangleStartX, rectangleStartY, point[0], point[1]);

            if (activeRectangle.width === 0 || activeRectangle.height === 0) { vector.restoreState(rectanglePrevState.shapes); } // zero rectangle is discarded
            else { saveHistory(rectanglePrevState); } // state saved before rectangle creation

            activeRectangle = null;
            rectanglePrevState = null;

            renderer.draw(vector.shapes, selectedRectangle);
        }

    }

    // need seperate event for when browser interrupts the drag
    // if this happens, discard the unfinished rectangle
    function pointerCancelEvent(event){
        isDragging = false;
        prevX = null; // reset stroke
        prevY = null;

        if (movingRectangle !== null){
            vector.restoreState(movePrevState.shapes);

            selectedRectangle = null;
            movingRectangle = null;
            movePrevState = null;

            renderer.draw(vector.shapes, selectedRectangle);

            return;
        }

        if (activeRectangle !== null){
            vector.restoreState(rectanglePrevState.shapes);

            activeRectangle = null;
            rectanglePrevState = null;

            renderer.draw(vector.shapes, selectedRectangle);
        }

    }

    canvas.addEventListener("pointerdown", pointerDownEvent);
    canvas.addEventListener("pointermove", pointerMoveEvent);
    canvas.addEventListener("pointerup", pointerUpEvent);
    canvas.addEventListener("pointercancel", pointerCancelEvent);

    clearButton.addEventListener("click", clearCanvas);
    undoButton.addEventListener("click", undo);
    redoButton.addEventListener("click", redo);

    colorPick.addEventListener("input", changeColor);

    //canvas.addEventListener("pointerdown", paint);

    renderer.draw(vector.shapes, selectedRectangle);
}

main();