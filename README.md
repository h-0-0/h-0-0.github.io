# phd.h-0-0.com

Source for my personal website. It is a small Jekyll site built by GitHub Pages, with no theme.

Run it locally:

    bundle install
    bundle exec jekyll serve

**Add a post:** create `_posts/YYYY-MM-DD-Name.md`, copying the front matter of an existing one. Set `math: true` if it contains equations.

**Add a photo:** `python3 scripts/add-photo.py photo.png my-photo` makes the small web versions. Then name it in `_data/photos.yml` (pages) or with `image:` at the top of a post. Each photo is used once.

**Add a publication:** edit `_data/papers.yml`. Its `bibtex` is what the Cite button copies.

**Add a poster or presentation:** edit `_data/talks.yml`. The section shows up on the publications page once there is an entry.

**The moving background** is `assets/js/living.js`: one WebGL shader for the pattern, the grain and the titles cut out of them. It pauses off screen and holds still for people who prefer reduced motion.

**Light and dark:** the colours for both are at the top of `_includes/style.css`. The page follows the visitor's device until they press the button in the menu.

**Chaos mode:** `assets/js/chaos.js`, only fetched when someone presses "Blow the privacy budget" in the footer or types `pwned`. Epsilon takes just over a minute to run out and the page gets wilder as it climbs; change `DECADE` at the top of the file to make it faster or slower. Then everything melts, a tunnel opens, and the angels who live at the end of it turn up (`tunnel.js`, which needs WebGL; without it the words just keep flying about). They change between three forms; keys 1, 2 and 3 pick one. `sound.js` makes the sound, which builds from almost nothing and has a Mute button. `you.js` lists what the page can tell about the visitor (time zone, browser, screen, battery and so on): it is all read in their own browser, and nothing is sent or saved.

The button under that list, and the angels, ask whether it may see more. Nothing is ticked beforehand, and each choice only does what its own line says: "Remember me" keeps a note of visits in the visitor's browser (`window.known` in `_layouts/default.html`, deleted by "Forget my visits" in the footer), "Where I am" and "My face" use the browser's own permission prompts and stay on the device, and "My internet address" asks [GeoJS](https://www.geojs.io), which is the only thing here that contacts anybody else. The page says all of this, so keep it true if you change it.

Type `angels` while it is running to skip to the end. If you change speeds or colours, keep it under three flashes a second. It moves copies of the words around on a layer above the page, then takes the layer away. Off for people who prefer reduced motion.
