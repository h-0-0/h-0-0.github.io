# phd.h-0-0.com

Source for my personal website. It is a small Jekyll site built by GitHub Pages, with no theme.

Run it locally:

    bundle install
    bundle exec jekyll serve

**Add a post:** create `_posts/YYYY-MM-DD-Name.md`, copying the front matter of an existing one. Set `math: true` if it contains equations.

**Add a photo:** `python3 scripts/add-photo.py photo.png my-photo` makes the small web versions. Then list it in `_data/photos.yml` to show it on the photography page.

**Add a paper:** edit `_data/papers.yml`.
