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

It then asks for more, six times, for something more personal each time (`ROUNDS` in `chaos.js` has the timings and wording). It is a joke about sites that do this, and it only works as one if it stays honest: nothing is ticked beforehand, "No thanks" is as easy as yes, "Stop asking" works, and each line says exactly what happens. What they can say yes to is `ask` in `you.js`:

- **Remember me** keeps a note of visits in their own browser (`window.known` in `_layouts/default.html`), deleted by "Forget my visits" in the footer.
- **My internet address** asks [GeoJS](https://www.geojs.io). This is the only thing here that contacts anybody else.
- **Where I am, how I hold this, what I last copied, my fonts and screens, one of my photos, my face, my voice** are all worked out on their device. Nothing is sent, recorded or kept, copied text is described and not shown, and the camera and microphone stop on leaving.

If you change any of it, change what the card and the line under the list say as well.

`pester.js` adds the pop-ups: classic scams, some using what the browser gave away. They are only ever pretend. There is nowhere to type, nothing is sent, every one says "Pretend pop-up", and pressing the button turns it over to explain how the real scam works. "Block them all" stops them for good. Don't use real company names in them. Pressing any button on one, closing it included, moves things along just like clicking on the page. The cards that really do ask for something say that they aren't one of the pretend ones, and ignore presses for the first second, so nobody agrees by accident. (Don't call the file `popups.js`: ad blockers may refuse to load it.)

Type `angels` while it is running to skip to the end. If you change speeds or colours, keep it under three flashes a second. It moves copies of the words around on a layer above the page, then takes the layer away. Off for people who prefer reduced motion.
