# Alien's Aliens Invaders

A browser arcade game built with p5.js. Each wave uses the alien sprites and formation shown in the preview. Select **Make New Aliens** to generate a different wave or **Fight Them** to play the current one.

[Original sketch on the p5.js Web Editor](https://editor.p5js.org/speccy88/sketches/hUoQ8AmcZ)

## Run locally

From the repository directory, start a local web server.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). The page loads p5.js 1.11.12 from jsDelivr and requires an internet connection. No build step is needed.

## Controls

| Action | Control |
| --- | --- |
| Move left or right | Left and right arrow keys or A and D |
| Fire | Space |
| Retry after a loss | Enter |
| Generate a new wave after a victory | Enter |
| Leave a battle | **Return To Menu** |

## Alien collection

Click an alien in the preview to save it in the browser's local storage. To transfer an alien to another browser or site, enter its 14-character code and select **Adopt Code**. Each site keeps its own collection.
