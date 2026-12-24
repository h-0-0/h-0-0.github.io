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

**Chaos mode:** `assets/js/chaos.js`, only fetched when someone presses "Blow the privacy budget" in the footer or types `pwned`. Epsilon takes just over a minute to run out and the page gets wilder as it climbs; change `DECADE` at the top of the file to make it faster or slower. After about a minute everything melts, then comes a tunnel, then the elves who live at the end of it (`assets/js/tunnel.js`, which needs WebGL; without it the words just keep flying about). Type `elves` while it is running to skip straight there. If you change the speeds or colours, keep it under three flashes a second. It moves copies of the words around on a layer above the page, then takes the layer away. Off for people who prefer reduced motion.
