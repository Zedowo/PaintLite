export function createVector(){
    var shapes = [];

    function addRectangle(x, y, color){
        var rectangle = {
            type: "rectangle",
            x: x,
            y: y,
            width: 0,
            height: 0,
            color: color.slice()
        }
        // note: width / height are 0
        // when we first press, we only know the starting corner
        // as we drag, that's when we know the full width and height calculated in updateRectangle

        shapes.push(rectangle);
        return rectangle; // need it returned for drag updates
    }

    function updateRectangle(rectangle, startX, startY, endX, endY){
        // we call update each time while dragging occurs
        // we need starting x and y as that changes the initial values actively change (we need to keep track of starting point)
        // also note: min() + abs() because ending point could be left and/or up of starting point (smaller)
        rectangle.x = Math.min(startX, endX);
        rectangle.y = Math.min(startY, endY);
        rectangle.width = Math.abs(startX - endX);
        rectangle.height = Math.abs(startY - endY);
    }

    function findTopRectangle(x, y){
        for (var i = shapes.length-1; i >= 0; i--) { // go backwards to find top-most
            var currShape = shapes[i];
            if (currShape.type === "rectangle"&&
                x >= currShape.x && x <= (currShape.x + currShape.width) &&
                y >= currShape.y && y <= (currShape.y + currShape.height)) { return currShape; }
        }

        return null;
    }

    function copyShape(shape){
        return {
            type: shape.type,
            x: shape.x,
            y: shape.y,
            width: shape.width,
            height: shape.height,
            color: shape.color.slice() // make copy of array to make sure it doesn't reference same thing
        }
    }

    function saveShapeState(){
        // create new array copy of shapes, with the elements populated with a copy of each shape
        // .map() calls the copyShape function, running each array element through the function
        return shapes.map(copyShape);
    }

    // expects shape array
    function restoreState(state){
        shapes.length = 0; // empty

        for (var i = 0; i < state.length; i++){
            var shape = state[i];
            shapes.push({
                type: shape.type,
                x: shape.x,
                y: shape.y,
                width: shape.width,
                height: shape.height,
                color: shape.color.slice()
            })
        }
        // note: we have to modify shape directly here to make sure it references the same array as return variable
    }

    return {shapes, saveShapeState, restoreState, addRectangle, updateRectangle, findTopRectangle};
}