export function createVector(){
    var shapes = [
        {
            type: "rectangle",
            x: 150,
            y: 150,
            width: 100,
            height: 60,
            color: [0, 0, 0, 255]
        }
    ]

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

    return {shapes, saveShapeState, restoreState};
}