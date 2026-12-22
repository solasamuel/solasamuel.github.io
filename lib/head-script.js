// The one inline script on every page. It runs in <head>, before the page is
// drawn: it applies a stored theme choice, marks the page as having scripts
// (so the theme button is shown), and handles the button. The Content
// Security Policy allows it by its hash, so any change here changes the hash.
export const HEAD_SCRIPT =
  '(function(){var d=document.documentElement,k="theme";d.classList.add("js");' +
  'try{var s=localStorage.getItem(k);if(s==="light"||s==="dark")d.dataset.theme=s}catch(e){}' +
  'var m=matchMedia("(prefers-color-scheme: dark)");' +
  'function cur(){return d.dataset.theme||(m.matches?"dark":"light")}' +
  'function label(){var b=document.querySelectorAll("[data-theme-toggle]");' +
  'for(var i=0;i<b.length;i++)b[i].textContent="theme: "+cur()}' +
  'if(m.addEventListener)m.addEventListener("change",label);' +
  'document.addEventListener("DOMContentLoaded",label);' +
  'document.addEventListener("click",function(e){' +
  'var b=e.target.closest&&e.target.closest("[data-theme-toggle]");if(!b)return;' +
  'var n=cur()==="dark"?"light":"dark";d.dataset.theme=n;' +
  'try{localStorage.setItem(k,n)}catch(e){}label()})})();';
