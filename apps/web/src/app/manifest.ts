import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NetStudy — IIIT Bhopal Syllabus Streaming",
    short_name: "NetStudy",
    description:
      "Netflix-style syllabus streaming platform for IIIT Bhopal UG & PG students.",
    start_url: "/",
    display: "standalone",
    background_color: "#0B0B0F",
    theme_color: "#E50914",
    orientation: "portrait-primary"
  };
}
