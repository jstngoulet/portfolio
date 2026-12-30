if(window.cast?.framework){
  const api=cast.framework,receiver=api.CastReceiverContext.getInstance();
  const namespace='urn:x-cast:dev.tizzle.crosscrew';
  const options=new api.CastReceiverOptions();
  options.customNamespaces={[namespace]:api.system.MessageType.JSON};
  let clear,owner;
  function reset(){owner=null;clearTimeout(clear);renderCrew({welcome:true})}
  receiver.addCustomMessageListener(namespace,event=>{
    if(owner&&event.senderId!==owner)return;
    owner=event.senderId;
    clearTimeout(clear);
    clear=setTimeout(reset,15000);
    renderCrew(event.data);
  });
  receiver.addEventListener(api.system.EventType.SENDER_DISCONNECTED,e=>{if(owner===e.senderId)reset()});
  receiver.start(options);
}
