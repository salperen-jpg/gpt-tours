import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet-defaulticon-compatibility";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";

type MapProps = {
  locations: number[][] | undefined;
  stopNames: string[];
};

const Map = ({ locations, stopNames }: MapProps) => {
  const isValidLocation = (location: number[]) =>
    Number.isFinite(location[0]) &&
    Number.isFinite(location[1]) &&
    (location[0] !== 0 || location[1] !== 0);
  const center = locations?.find(isValidLocation) as
    | [number, number]
    | undefined;

  if (!center) {
    return <p>Map locations are unavailable for this tour.</p>;
  }

  return (
    <section>
      <article className="border-4 border-primary rounded-s">
        <MapContainer
          center={center}
          zoom={13}
          style={{ height: "30rem", width: "100%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            className="border-solid border-2 rounded-md"
          />
          {locations?.map((location, index) => {
            if (!isValidLocation(location)) {
              return null;
            }

            return (
              <Marker
                key={index}
                position={[location[0], location[1]]}
              >
                <Popup>
                  <h3>{stopNames?.[index] ?? ""}</h3>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </article>
    </section>
  );
};
export default Map;
