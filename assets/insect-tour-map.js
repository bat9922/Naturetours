const area = document.getElementById('tour-map-area');
const reset = document.querySelector('.tour-map-center');
function centerMap() {
    reset.hidden = area.scrollWidth <= area.clientWidth;
    area.scrollLeft = area.scrollWidth * .445 - area.clientWidth / 2;
}
reset.addEventListener('click', centerMap);
centerMap();
if ('ResizeObserver' in window) new ResizeObserver(centerMap).observe(area);
