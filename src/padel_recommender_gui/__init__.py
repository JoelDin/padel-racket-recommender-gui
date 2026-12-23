"""Web interface for the padel racket recommender."""

from importlib.metadata import PackageNotFoundError, version

try:
    __version__ = version("padel-recommender-gui")
except PackageNotFoundError:  # run from a folder, without installing
    __version__ = "0"
