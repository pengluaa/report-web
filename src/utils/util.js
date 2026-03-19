
/**
 * @description 获取当前时间
 * @param { String } unit
 * @returns {Number}
 */
export function now(unit = "ms") {
    if (unit === "ms") {
        return +new Date();
    }
    return Math.floor(+new Date() / 1000);
}

/**
 * @description 生成uuid
 * @returns {String}
 */
export function generateUUID() {
    var d = new Date().getTime();
    var uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = (d + Math.random() * 16) % 16 | 0;
        d = Math.floor(d / 16);
        return (c == 'x' ? r : (r & 0x3 | 0x8)).toString(16)
    });
    return uuid
}

/**
 * @description 是否是数组
 * @param {Object} obj 
 * @returns {Boolean}
 */
export function isArray(obj) {
    return Object.prototype.toString.call(obj) === "[object Array]";
}

/**
 * @description 是否是对象
 * @param {Object} obj 
 * @returns {Boolean}
 */
export function isObject(obj) {
    return Object.prototype.toString.call(obj) === "[object Object]";
}

/**
 * @description 对象深拷贝
 * @param {Object} obj 
 * @returns {Object}
 */
export const deepCopy = function (obj) {
    return JSON.parse(JSON.stringify(obj));
};