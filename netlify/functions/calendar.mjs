import {getStore} from '@netlify/blobs'
import {handle} from '../../engine.mjs'
export default req=>handle(req,getStore({name:'barber-calendar-v1',consistency:'strong'}),process.env.BARBER_KEY)
