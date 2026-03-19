/**
 * @description ajax
 * @param {String} url 
 * @param {String} method -defalut GET
 * @param {Object} data 
 */
export default function(url, method, data) {
    method = (method || "get").toUpperCase();
    const xhr = new XMLHttpRequest();
    xhr.addEventListener("load", function () {
        // console.log(this.response);
    });
    xhr.open(method, url);
    xhr.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
    let payload = null;
    if ("POST" === method) {
        payload = Object.keys(data)
            .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(data[k])}`)
            .join("&");
    }
    xhr.send(payload);
}